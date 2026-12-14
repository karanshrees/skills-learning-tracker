
let appData = null; //Store fetched data in memeory

// Step 1: Function to fetch data from JSON file
async function loadTrackerData() {
    try {
        // 1. Check if saved data already exist in browser localStorage
        const savedData = localStorage.getItem('skillsTrackerData');

        if (savedData) {
            // Convert saved text back into a Javascript object
            appData = JSON.parse(savedData);
        }

        else {
            // First time visit: fetch default starter data from data.json
            const response = await fetch('./data.json');
            appData = await response.json();

            // Save initial copy into localStorage
            localStorage.setItem('skillsTrackerData', JSON.stringify(appData));
        }

        //  Render user profile details
        renderUserProfile(appData.user);
        // Render the list of skills
        renderSkills(appData.skills);
        populateSkillDropdown(appData.skills);
        renderHeatmap(); // Render the heatmap after loading data
    } catch (error) {
        console.error('Error fetching tracker data:', error);
    }
}

// Populate modal select box with exsting skills
function populateSkillDropdown(skills) {
    const selectElement = document.getElementById('skill-select');
    selectElement.innerHTML = ''; // Clear existing options

    skills.forEach(skill => {
        const option = document.createElement('option');
        option.value = skill.id;
        option.textContent = skill.name;
        selectElement.appendChild(option);
    });
}

//Modal open & close controls
const modal = document.getElementById('log-modal');
const logSessionBtn = document.getElementById('log-session-btn');
const closeBtn = document.getElementById('close-modal-btn');
const cancelBtn = document.getElementById('cancel-btn');

logSessionBtn.addEventListener('click', () => modal.classList.remove('hidden'));
closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
cancelBtn.addEventListener('click', () => modal.classList.add('hidden'));

//Create New Skill Modal controls
const newSkillModal = document.getElementById('new-skill-modal');
const addSkillBtn = document.getElementById('add-skill-btn');
const closeNewSkillBtn = document.getElementById('close-new-skill-btn');
const cancelNewSkillBtn = document.getElementById('cancel-new-skill-btn');

addSkillBtn.addEventListener('click', () => newSkillModal.classList.remove('hidden'));
closeNewSkillBtn.addEventListener('click', () => newSkillModal.classList.add('hidden'));
cancelNewSkillBtn.addEventListener('click', () => newSkillModal.classList.add('hidden'));


// Step 2: Function to display user information
function renderUserProfile(user) {
    const nameElement = document.getElementById('user-name');
    const avatarElement = document.getElementById('user-avatar');

    nameElement.textContent = user.name;
    avatarElement.src = user.avatar;
    avatarElement.alt = `${user.name}'s Avatar`;
}

//Step 3: Function to create and insert skill cards
function renderSkills(skills) {
    const container = document.getElementById('skills-container');
    container.innerHTML = ''; // Clear container

    skills.forEach(skill => {
        //Create card element
        const card = document.createElement('div');
        card.className = 'skill-card';
        card.style.borderLeft = `5px solid ${skill.color}`;

        // Calculate completion percentage (capped at 100%)
        const percentage = Math.min(Math.round((skill.completedHours / skill.targetHours) * 100), 100);

        //Fill card HTML content
        card.innerHTML = `
        <div class="card-top">
            <div>
                <h3>${skill.name}</h3>
                <p class="category">${skill.category} </p>
            </div>
            <button class="delete-skill-btn" title="Delete Skill">&times;</button>
        </div>
       

        <!-- Visual Progress Bar -->
        <div class="progress-bar-container">
            <div class="progress-bar-fill" style="width: ${percentage}%; background-color: ${skill.color};"></div>
        </div>

        <div class="progress-info">
          <span class="hours">${skill.completedHours} / ${skill.targetHours} hours </span>
          <span class="streak">🔥 ${skill.streakDays} day streak </span>
        </div>
        `;

        //Delete logic to specific skill card
        const deleteBtn = card.querySelector('.delete-skill-btn');
        deleteBtn.addEventListener('click', () => deleteSkill(skill.id));

        //Append card to container
        container.appendChild(card);
    });
}


function deleteSkill(skillId) {
    // Filter out the skill to be deleted
    appData.skills = appData.skills.filter(skill => skill.id !== skillId);

    // Update localStorage with the modified data
    localStorage.setItem('skillsTrackerData', JSON.stringify(appData)); 
    renderSkills(appData.skills);
    populateSkillDropdown(appData.skills); // Update the dropdown after deletion
}


// Render 84-day (12-week) Practice Activity Heatmap
function renderHeatmap() {
    const grid = document.getElementById('heatmap-grid');
    grid.innerHTML = ''; // Clear container

    if(!appData.activityLog){
        appData.activityLog = {}; // Initialize if not present
    }

    const totalDays = 84; // 12 weeks
    const today = new Date();

    for (let i = totalDays - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);
        const dateKey = date.toISOString().split('T')[0]; // Format: YYYY-MM-DD

        const hours = appData.activityLog[dateKey] || 0; // Default to 0 if no entry

        //Determine color intensity level based on hours logged
        let level = 'level-0'; // Default: no activity
        if(hours > 0 && hours < 1.5 ) level = 'level-1';
        else if(hours >= 1.5 && hours < 3) level = 'level-2';
        else if(hours >= 3) level = 'level-3';

        const square = document.createElement('div');
        square.className = `heatmap-day ${level}`;
        square.title = `${dateKey}: ${hours} hours practiced`;
        
        grid.appendChild(square);
    }   
}

// Step 4: Handle log Session Form Submission 
const logForm = document.getElementById('log-session-form');

logForm.addEventListener('submit', (event) => {
    event.preventDefault();

    //Get values from the form inputs
    const selectedSkillId = document.getElementById('skill-select').value;
    const hoursLogged = parseFloat(document.getElementById('hours-input').value);

    //Find the matching skill object inside appData
    const skillToUpdate = appData.skills.find(skill => skill.id === selectedSkillId);

    if (skillToUpdate && hoursLogged > 0) {
        skillToUpdate.completedHours += hoursLogged;
        skillToUpdate.streakDays += 1; // Increment streak days

        // Record hours in today's activityLog for the heatmap
        if (!appData.activityLog) appData.activityLog = {};
        const todayKey = new Date().toISOString().split('T')[0];
        appData.activityLog[todayKey] = (appData.activityLog[todayKey] || 0) + hoursLogged;

        // Update localStorage with the modified data
        localStorage.setItem('skillsTrackerData', JSON.stringify(appData));

        renderSkills(appData.skills);
        renderHeatmap(); // Update the heatmap after logging session
        logForm.reset();
        modal.classList.add('hidden');
    }
});

//Handle Create New Skill Form Submission
const newSkillForm = document.getElementById('new-skill-form');

newSkillForm.addEventListener('submit', (event) => {
    event.preventDefault();

    //Build a new skill object matching our data.json structure
    const newSkill = {
        id: Date.now().toString(), // Unique ID based on timestamp
        name: document.getElementById('skill-name-input').value.trim(),
        category: document.getElementById('skill-category-input').value.trim(),
        targetHours: parseFloat(document.getElementById('skill-target-input').value),
        completedHours: 0,
        streakDays: 0,
        color: document.getElementById('skill-color-input').value
    };

    // Add the new skill to the appData
    appData.skills.push(newSkill);

    // Update localStorage with the modified data
    localStorage.setItem('skillsTrackerData', JSON.stringify(appData));

    // Re-render the skills grid
    renderSkills(appData.skills);
    populateSkillDropdown(appData.skills); // Update the dropdown with the new skill


    // Reset the form and close the modal
    newSkillForm.reset();
    newSkillModal.classList.add('hidden');
});

//Step 4: Run the function when page finishes loading
loadTrackerData();
