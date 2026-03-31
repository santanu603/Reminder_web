const API = "http://192.168.0.12:5000";

let isRinging = false;

// Ask notification permission ONCE
if ("Notification" in window) {
    Notification.requestPermission();
}

// ================= ADD REMINDER =================
async function addReminder() {
    const text = document.getElementById("text").value;
    const datetime = document.getElementById("datetime").value;

    await fetch(API + "/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, datetime })
    });

    loadReminders();
}

// ================= LOAD =================
async function loadReminders() {
    const res = await fetch(API + "/reminders");
    const data = await res.json();

    const list = document.getElementById("list");
    list.innerHTML = "";

    data.forEach(r => {
        const li = document.createElement("li");

        li.innerHTML = `
            <b>${r.text}</b><br>
            ${new Date(r.datetime).toLocaleString()}
            <br><br>

            <button onclick="editReminder('${r._id}', '${r.text}', '${r.datetime}')">✏️ Edit</button>
            <button class="delete" onclick="deleteReminder('${r._id}')">🗑 Delete</button>
        `;

        list.appendChild(li);
    });
}

// ================= DELETE =================
async function deleteReminder(id) {
    await fetch(API + "/delete/" + id, { method: "DELETE" });
    loadReminders();
}

// ================= REMINDER CHECK =================
const triggeredReminders = new Set();

setInterval(async () => {
    const res = await fetch(API + "/reminders");
    const data = await res.json();

    const now = new Date().getTime();

    data.forEach(r => {
        const reminderTime = new Date(r.datetime).getTime();

        if (
            now >= reminderTime &&
            now <= reminderTime + 60000 &&
            !triggeredReminders.has(r._id)
        ) {
            triggeredReminders.add(r._id);

            console.log("🔥 Reminder Triggered:", r.text);

            const alarm = document.getElementById("alarm");

            // ✅ START ALARM
            isRinging = true;
            alarm.loop = true;
            alarm.currentTime = 0;
            alarm.play().catch(() => {
                console.log("Click Enable Sound first");
            });

            // 🔔 Notification
            setTimeout(() => {
                navigator.serviceWorker.getRegistration().then(reg => {
                    if (reg && Notification.permission === "granted") {
                        reg.showNotification("⏰ Reminder", {
                            body: r.text,
                            icon: "https://cdn-icons-png.flaticon.com/512/1827/1827392.png",
                            requireInteraction: true
                        });
                    }
                });
            }, 500);

            // 🌙 Popup
            showPopup("⏰ " + r.text);
        }
    });
}, 1000);

// ================= EDIT =================
function editReminder(id, oldText, oldDatetime) {
    const newText = prompt("Edit reminder text:", oldText);
    const formattedDate = oldDatetime.slice(0,16);
    const newDatetime = prompt("Edit date-time:", formattedDate);

    if (!newText || !newDatetime) return;

    fetch(API + "/update/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            text: newText,
            datetime: newDatetime
        })
    }).then(() => loadReminders());
}

// ================= ENABLE SOUND =================
function enableSound() {
    const alarm = document.getElementById("alarm");

    alarm.volume = 0;

    alarm.play().then(() => {
        alarm.pause();
        alarm.currentTime = 0;
        alarm.volume = 1;

        alert("🔊 Sound Enabled!");
    }).catch(() => {
        alert("Click again to enable sound");
    });
}

// ================= POPUP =================
function showPopup(message) {
    document.getElementById("popupText").innerText = message;
    document.getElementById("reminderPopup").style.display = "flex";
}

function closePopup() {
    document.getElementById("reminderPopup").style.display = "none";

    const alarm = document.getElementById("alarm");
    alarm.pause();
    alarm.currentTime = 0;
    alarm.loop = false;

    isRinging = false;
}

// ================= SERVICE WORKER =================
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(() => console.log("Service Worker Registered"))
        .catch(err => console.log("SW Error:", err));
}

// ================= TAB SWITCH FIX =================
document.addEventListener("visibilitychange", () => {
    const alarm = document.getElementById("alarm");

    if (!document.hidden && isRinging && alarm.paused) {
        alarm.play().catch(() => {});
    }
});

// INIT
loadReminders();
