'use strict';

var authPage = document.querySelector('#auth-page');
var chatPage = document.querySelector('#chat-page');
var loginForm = document.querySelector('#loginForm');
var registerForm = document.querySelector('#registerForm');
var messageArea = document.querySelector('#messageArea');
var channelList = document.querySelector('#channelList');
var userList = document.querySelector('#userList');
var currentRoomNameDisplay = document.querySelector('#current-room-name');
var messageInput = document.querySelector('#message');

var stompClient = null;
var currentUser = null;
var currentRoom = "General";
var currentRoomType = "PUBLIC"; // PUBLIC or PRIVATE (DM)

// ---- UI Helpers: Toast & Modal ----
function showToast(message, type = 'success') {
    var container = document.getElementById('toast-container');
    var toast = document.createElement('div');
    toast.className = `toast ${type}`;
    var icon = type === 'success' ? 'check_circle' : 'error';
    toast.innerHTML = `<i class="material-icons" style="color:${type === 'success' ? '#2ea043' : '#f85149'}">${icon}</i> ${message}`;
    container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function showPromptModal(title, callback) {
    var overlay = document.getElementById('custom-modal-overlay');
    var titleEl = document.getElementById('modal-title');
    var inputEl = document.getElementById('modal-input');
    var confirmBtn = document.getElementById('modal-confirm-btn');

    titleEl.innerText = title;
    inputEl.value = '';
    overlay.classList.remove('hidden');
    inputEl.focus();

    // Cleanup old listener
    var newBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);

    newBtn.onclick = () => {
        if (inputEl.value.trim()) {
            callback(inputEl.value.trim());
            closeModal();
        } else {
            inputEl.style.border = "1px solid red";
        }
    };
}
function closeModal() {
    document.getElementById('custom-modal-overlay').classList.add('hidden');
}

// Auth UI Toggle
function showRegister() {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
}
function showLogin() {
    registerForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
}
// Toggle Avatar Selection
function toggleAvatarSelection() {
    var grid = document.querySelector('.avatar-grid');
    if (grid.classList.contains('show')) {
        grid.classList.remove('show');
    } else {
        grid.classList.add('show');
    }
}

function previewImage(input) {
    if (input.files && input.files[0]) {
        var reader = new FileReader();
        reader.onload = function (e) {
            document.getElementById('preview-img').src = e.target.result;
            selectedAvatarUrl = null; // Clear preset
            clearAvatarSelection();
        }
        reader.readAsDataURL(input.files[0]);
    }
}

var selectedAvatarUrl = null;

function selectAvatar(imgElement) {
    selectedAvatarUrl = imgElement.src;
    document.getElementById('preview-img').src = imgElement.src;

    // Clear file input so manual upload is reset
    var fileInput = document.getElementById('profile-file');
    fileInput.value = "";

    // UI Highlight
    clearAvatarSelection();
    imgElement.classList.add('selected');
}

function clearAvatarSelection() {
    document.querySelectorAll('.avatar-option').forEach(img => img.classList.remove('selected'));
}

// Logic: Login
loginForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var username = document.getElementById('login-username').value;
    var password = document.getElementById('login-password').value;

    fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username, password: password })
    })
        .then(response => {
            if (response.ok) return response.json();
            throw new Error('Invalid Credentials');
        })
        .then(user => {
            enterChat(user);
        })
        .catch(err => showToast(err.message, 'error'));
});

// Logic: Register
registerForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var formData = new FormData();
    var fileInput = document.getElementById('profile-file');

    // 1. Upload Image First (if exists)
    if (fileInput.files.length > 0) {
        var uploadData = new FormData();
        uploadData.append('file', fileInput.files[0]);

        fetch('/api/files/upload', { method: 'POST', body: uploadData })
            .then(res => res.text())
            .then(imageUrl => {
                completeRegistration(imageUrl);
            });
    } else {
        completeRegistration(null);
    }
});

function completeRegistration(imageUrl) {
    var finalImage = imageUrl || selectedAvatarUrl || "https://via.placeholder.com/40";

    var user = {
        fullName: document.getElementById('reg-name').value,
        username: document.getElementById('reg-username').value,
        password: document.getElementById('reg-password').value,
        tagline: document.getElementById('reg-tagline').value,
        profileImage: finalImage
    };
    console.log("Registering:", user);

    fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
    })
        .then(res => {
            if (res.ok) {
                showToast("Registration Successful! Please Login.", 'success');
                showLogin();
            } else {
                showToast("Username already taken!", 'error');
            }
        });
}

function enterChat(user) {
    currentUser = user;
    authPage.classList.add('hidden');
    chatPage.classList.remove('hidden');

    // Set My Profile
    document.getElementById('my-name-display').innerText = user.fullName;
    document.getElementById('my-avatar-img').src = user.profileImage || "https://via.placeholder.com/40";

    // Connect WebSocket
    var socket = new SockJS('/ws');
    stompClient = Stomp.over(socket);
    stompClient.connect({}, onConnected, onError);
}

function onConnected() {
    stompClient.subscribe('/topic/public', onMessageReceived);

    // Join Default
    enterRoom("General");
    loadChannels();
    loadUsers();

    // Announce Join
    stompClient.send("/app/chat.addUser", {}, JSON.stringify({
        sender: currentUser.username, type: 'JOIN', room: 'General'
    }));
}

function onError() { alert("Could not connect to WebSocket"); }

function logout() {
    if (currentUser) {
        fetch('/api/auth/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: currentUser.username })
        }).then(() => location.reload());
    } else {
        location.reload();
    }
}

// ---- Chat Logic ----

function loadChannels() {
    fetch('/api/channels')
        .then(res => res.json())
        .then(channels => {
            channelList.innerHTML = '';
            channels.forEach(ch => {
                var li = document.createElement('li');
                li.className = 'list-item';
                if (ch.name === currentRoom) li.classList.add('active');
                li.innerHTML = `
                <div class="avatar-circle">#</div>
                <div class="item-info" style="flex:1"><div class="item-title">${ch.name}</div></div>
                <span id="badge-${ch.name}" class="unread-badge">NEW</span>
            `;
                li.onclick = () => enterRoom(ch.name);
                channelList.appendChild(li);
            });
        });
}

function loadUsers() {
    fetch('/api/users')
        .then(res => res.json())
        .then(users => {
            userList.innerHTML = '';
            users.forEach(u => {
                if (u.username === currentUser.username) return; // Don't show self

                var li = document.createElement('li');
                li.className = 'list-item';
                var imgUrl = u.profileImage || "https://via.placeholder.com/40";

                // DM ID logic
                var participants = [currentUser.username, u.username].sort();
                var dmId = "DM_" + participants.join("_");

                li.innerHTML = `
                <img src="${imgUrl}" class="avatar-circle-img">
                <div class="item-info" style="flex:1">
                    <div class="item-title">${u.fullName}</div>
                    <div class="item-subtitle">${u.tagline || ''}</div>
                </div>
                <span id="badge-${dmId}" class="unread-badge">NEW</span>
            `;
                // DM Logic: Clicking user opens DM room
                li.onclick = () => enterDM(u);
                userList.appendChild(li);
            });
        });
}

function enterRoom(roomName) {
    currentRoom = roomName;
    currentRoomType = "PUBLIC";
    currentRoomNameDisplay.innerText = "#" + roomName;

    // Clear Badge
    var badge = document.getElementById('badge-' + roomName);
    if (badge) badge.classList.remove('active');

    loadHistory(roomName);
}

function enterDM(targetUser) {
    // Unique Room ID for DM: sort inputs so "A-B" is same as "B-A"
    var participants = [currentUser.username, targetUser.username].sort();
    var dmRoomId = "DM_" + participants.join("_");

    currentRoom = dmRoomId;
    currentRoomType = "PRIVATE";
    currentRoomNameDisplay.innerText = "DM: " + targetUser.fullName;
    loadHistory(dmRoomId);
}

function triggerSend() {
    var content = messageInput.value.trim();
    if (content && stompClient) {
        var msg = {
            sender: currentUser.username,
            content: content,
            type: 'CHAT',
            room: currentRoom
        };
        stompClient.send("/app/chat.sendMessage", {}, JSON.stringify(msg));
        messageInput.value = '';
    }
}

function onMessageReceived(payload) {
    var message = JSON.parse(payload.body);

    // If message is for a different room, show badge
    if (message.room !== currentRoom) {
        var badge = document.getElementById('badge-' + message.room);
        if (badge) badge.classList.add('active');
        showToast("New message in " + message.room, 'success'); // Optional Notification
    } else {
        renderMessage(message);
        // Mark as read in DB if we wanted: fetch('/api/users/read/'+currentUser.username+'/'+currentRoom, {method:'POST'});
    }
}

function loadHistory(room) {
    messageArea.innerHTML = '';
    fetch('/api/history/' + room)
        .then(res => res.json())
        .then(msgs => {
            msgs.forEach(renderMessage);
            messageArea.scrollTop = messageArea.scrollHeight;
        });
}

function renderMessage(message) {
    var li = document.createElement('li');
    if (message.type === 'JOIN' || message.type === 'LEAVE') {
        li.className = 'event-message';
        li.innerText = message.content;
    } else {
        li.className = 'chat-message';
        if (message.sender === currentUser.username) li.classList.add('my-message');
        else li.classList.add('other-message');

        li.innerHTML = `
            <span class="message-sender">${message.sender}</span>
            <div>${message.content}</div>
        `;
    }
    messageArea.appendChild(li);
    messageArea.scrollTop = messageArea.scrollHeight;
}

function createNewGroup() {
    showPromptModal("Create New Channel", (name) => {
        fetch('/api/channels', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name })
        }).then(loadChannels);
    });
}
