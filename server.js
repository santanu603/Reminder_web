const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// MongoDB connection
mongoose.connect("mongodb://127.0.0.1:27017/reminderDB");

// Schema
const reminderSchema = new mongoose.Schema({
    text: String,
    datetime: Date,
});

const Reminder = mongoose.model("Reminder", reminderSchema);

// Add reminder
app.post("/add", async (req, res) => {
    const { text, datetime } = req.body;
    const newReminder = new Reminder({ text, datetime });
    await newReminder.save();
    res.send("Saved");
});

// Get reminders
app.get("/reminders", async (req, res) => {
    const reminders = await Reminder.find();
    res.json(reminders);
});

// Delete reminder
app.delete("/delete/:id", async (req, res) => {
    await Reminder.findByIdAndDelete(req.params.id);
    res.send("Deleted");
});

app.listen(5000, "0.0.0.0", () => {
    console.log("Server running on all devices");
});

// Update reminder
app.put("/update/:id", async (req, res) => {
    const { text, datetime } = req.body;

    await Reminder.findByIdAndUpdate(req.params.id, {
        text,
        datetime
    });

    res.send("Updated");
});