// App State
let timer = null;
let maxTime = 25 * 60;
let timeLeft = maxTime;
let currentMode = 'work';
let isRunning = false;

let completedTasks = parseInt(localStorage.getItem('focus_completed') || '0');
let tasks = JSON.parse(localStorage.getItem('focus_tasks') || '[]');

let audioCtx = null;
let activeNoiseNode = null;

// DOM Elements
const timeDisplay = document.getElementById('timeDisplay');
const timerStatus = document.getElementById('timerStatus');
const startBtn = document.getElementById('startBtn');
const completedCount = document.getElementById('completedCount');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const taskCount = document.getElementById('taskCount');
const progressRing = document.getElementById('progressRing');

const FULL_CIRCUMFERENCE = 628; // 2 * PI * r (r=100)

completedCount.textContent = completedTasks;

// Timer Functions
function updateDisplay() {
    const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const secs = (timeLeft % 60).toString().padStart(2, '0');
    timeDisplay.textContent = `${mins}:${secs}`;
    document.title = `${mins}:${secs} — FocusFlow`;

    // SVG Progress Ring Animation
    const fraction = timeLeft / maxTime;
    const offset = FULL_CIRCUMFERENCE - (fraction * FULL_CIRCUMFERENCE);
    progressRing.style.strokeDashoffset = offset;
}

function startTimer() {
    if (isRunning) {
        clearInterval(timer);
        isRunning = false;
        startBtn.textContent = 'Start Session';
        timerStatus.textContent = 'PAUSED';
        return;
    }

    isRunning = true;
    startBtn.textContent = 'Pause';
    timerStatus.textContent = currentMode === 'work' ? 'IN FOCUS MODE' : 'RESTING';

    timer = setInterval(() => {
        if (timeLeft > 0) {
            timeLeft--;
            updateDisplay();
        } else {
            clearInterval(timer);
            isRunning = false;
            startBtn.textContent = 'Start Session';
            if (currentMode === 'work') {
                completedTasks++;
                localStorage.setItem('focus_completed', completedTasks);
                completedCount.textContent = completedTasks;
                alert('Focus session completed! Great work.');
            }
        }
    }, 1000);
}

function resetTimer() {
    clearInterval(timer);
    isRunning = false;
    startBtn.textContent = 'Start Session';
    
    if (currentMode === 'work') maxTime = 25 * 60;
    else if (currentMode === 'short') maxTime = 5 * 60;
    else maxTime = 15 * 60;
    
    timeLeft = maxTime;
    timerStatus.textContent = 'READY TO FOCUS';
    updateDisplay();
}

// Mode Buttons
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        currentMode = e.target.getAttribute('data-mode');
        resetTimer();
    });
});

startBtn.addEventListener('click', startTimer);
document.getElementById('resetBtn').addEventListener('click', resetTimer);

// Audio Atmosphere Generator
function toggleAmbient(type, buttonEl) {
    if (activeNoiseNode) {
        activeNoiseNode.stop();
        activeNoiseNode = null;
        document.querySelectorAll('.sound-card').forEach(b => b.classList.remove('active'));
        if (buttonEl.dataset.active === 'true') {
            buttonEl.dataset.active = 'false';
            return;
        }
    }

    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = audioCtx.createBufferSource();
    whiteNoise.buffer = buffer;
    whiteNoise.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = type === 'rain' ? 'lowpass' : 'bandpass';
    filter.frequency.value = type === 'rain' ? 800 : 1200;

    const gain = audioCtx.createGain();
    gain.gain.value = 0.05;

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    whiteNoise.start();
    activeNoiseNode = whiteNoise;
    buttonEl.classList.add('active');
    buttonEl.dataset.active = 'true';
}

document.getElementById('rainBtn').addEventListener('click', (e) => toggleAmbient('rain', e.currentTarget));
document.getElementById('noiseBtn').addEventListener('click', (e) => toggleAmbient('noise', e.currentTarget));

// Task Manager
function renderTasks() {
    taskList.innerHTML = tasks.map((t, index) => `
        <li class="task-item ${t.done ? 'completed' : ''}">
            <span onclick="toggleTask(${index})">${t.text}</span>
            <button onclick="deleteTask(${index})">✕</button>
        </li>
    `).join('');
    taskCount.textContent = `${tasks.length} tasks`;
    localStorage.setItem('focus_tasks', JSON.stringify(tasks));
}

function addTask() {
    const text = taskInput.value.trim();
    if (!text) return;
    tasks.push({ text, done: false });
    taskInput.value = '';
    renderTasks();
}

function toggleTask(index) {
    tasks[index].done = !tasks[index].done;
    renderTasks();
}

function deleteTask(index) {
    tasks.splice(index, 1);
    renderTasks();
}

document.getElementById('addTaskBtn').addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addTask(); });

// Initial Render
updateDisplay();
renderTasks();