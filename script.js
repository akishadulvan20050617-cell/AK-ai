// ඔබේ API යතුර මෙහි ඇතුළත් කරන්න.
const API_KEY = "AIzaSyDza4d8bJgK3vn3GAOoG0PJA4I6ltU8WjE"; 

const CHAT_HISTORY_KEY = 'geminiChatHistory'; // Local Storage යතුර

const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');
const errorMessage = document.getElementById('error-message');
const attachButton = document.getElementById('attach-button');
const fileInput = document.getElementById('file-input');
const historyButton = document.getElementById('history-button');

// සංවාද ඉතිහාසය සඳහා අරාව (මෙය API වෙත යවනු ලබන message history එකයි)
let conversation = [];

// Local Storage වෙතින් ඉතිහාසය පටවා පෙන්වීමට
function loadAndDisplayHistory() {
    const historyString = localStorage.getItem(CHAT_HISTORY_KEY);
    if (historyString) {
        try {
            const history = JSON.parse(historyString);
            
            // ඉතිහාසය API වෙත යැවීමට සහ දර්ශනය කිරීමට සූදානම් කිරීම
            conversation = history;
            
            // chat-box එක හිස් කර නැවත පණිවිඩ පෙන්වයි
            chatBox.innerHTML = ''; 
            history.forEach(msg => {
                if (msg.role === 'user' || msg.role === 'model') {
                    // Gemini ආකෘතියේ 'model' යනු 'bot' යන්නයි.
                    const sender = msg.role === 'user' ? 'user' : 'bot';
                    // msg.parts[0].text මගින් පණිවිඩය ලබා ගැනීම
                    addMessage(msg.parts[0].text, sender, false); 
                }
            });
            // මුල් පිළිගැනීමේ පණිවිඩය නැවත එක් කිරීමෙන් වළකී
            return true; 
        } catch (e) {
            console.error("Local Storage ඉතිහාසය කියවීමේ දෝෂය:", e);
            localStorage.removeItem(CHAT_HISTORY_KEY); // දූෂිත දත්ත ඉවත් කරයි
        }
    }
    // මුල් පිළිගැනීමේ පණිවිඩය එක් කරයි
    addMessage('ආයුබෝවන්! මම ජෙමිනි. ඔබගේ ප්‍රශ්නය කුමක්ද?', 'bot', false);
    return false;
}

// Local Storage හි ඉතිහාසය සුරැකීම
function saveHistory() {
    // සත්‍ය Gemini API වෙත යවන ආකාරයේ සංවාද ව්‍යුහය සුරකියි
    localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(conversation));
}

// පණිවිඩයක් chat-box එකට එක් කරන ශ්‍රිතය
function addMessage(text, sender, save = true) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', `${sender}-message`);
    
    const paragraph = document.createElement('p');
    // ආරක්ෂිතව HTML ඇතුළත් කිරීම (අවශ්‍ය නම් markdown හැසිරවීම සඳහා)
    paragraph.textContent = text; 
    
    messageDiv.appendChild(paragraph);
    chatBox.appendChild(messageDiv);
    
    // නවතම පණිවිඩයට අනුරූපව පහළට අනුචලනය කිරීම
    chatBox.scrollTop = chatBox.scrollHeight;
    
    // API ඇමතුමෙන් ලැබුණු පණිවිඩ පමණක් ඉතිහාසයට එක් කරයි
    if (save) {
        const role = sender === 'user' ? 'user' : 'model';
        conversation.push({
            role: role,
            parts: [{ text: text }]
        });
        saveHistory();
    }
}

// ජෙමිනි API වෙත ඉල්ලීම යවන ශ්‍රිතය
async function getGeminiResponse(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
    
    // නවතම පරිශීලක පණිවිඩය සංවාදයට එක් කරන්න (එය addMessage ශ්‍රිතය තුළදී සිදු නොවන බැවින්)
    conversation.push({ role: "user", parts: [{ text: prompt }] });

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                // මුළු සංවාද ඉතිහාසයම API වෙත යවයි
                contents: conversation, 
            }),
        });
        
        if (!response.ok) {
            throw new Error(`HTTP දෝෂය! තත්ත්වය: ${response.status}`);
        }
        
        const data = await response.json();
        
        // ජෙමිනිගේ පිළිතුර ලබා ගැනීම
        const botResponse = data.candidates[0].content.parts[0].text;
        addMessage(botResponse, 'bot'); // පිළිතුර දර්ශනය කර ඉතිහාසයට සුරකියි
        
    } catch (error) {
        console.error('API ඇමතීමේ දෝෂය:', error);
        errorMessage.textContent = 'API ඇමතීමේදී දෝෂයක් ඇති විය. ඔබේ යතුර පරීක්ෂා කරන්න.';
        // දෝෂයක් ඇති වුවහොත්, අවසාන පරිශීලක පණිවිඩය ඉතිහාසයෙන් ඉවත් කරයි
        conversation.pop(); 
        addMessage('කණගාටුයි, මට දැනට පිළිතුරක් ලබා දිය නොහැක.', 'bot', false);
    } finally {
        userInput.value = '';
        sendButton.disabled = false;
        userInput.focus();
    }
}

// පණිවිඩයක් යැවීමට අදාළ ප්‍රධාන ශ්‍රිතය
function sendMessage() {
    const userText = userInput.value.trim();
    
    if (userText === "") {
        return; 
    }
    
    // පරිශීලකයාගේ පණිවිඩය දර්ශනය කරයි (නමුත් තවමත් 'conversation' අරාවට එක් නොකරයි)
    addMessage(userText, 'user', false); 
    
    sendButton.disabled = true;
    errorMessage.textContent = ''; 
    
    // ජෙමිනිගෙන් ප්‍රතිචාරය ඉල්ලයි (මෙහිදී conversation අරාවට එක් කරයි)
    getGeminiResponse(userText);
}

// 'යවන්න' බොත්තම ක්ලික් කිරීමේ සිදුවීම
sendButton.addEventListener('click', sendMessage);

// Enter යතුර එබීමේ සිදුවීම
userInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
});

// ගොනු ඇමිණීමේ බොත්තම ක්ලික් කළ විට සැඟවුණු input එක විවෘත කිරීම
attachButton.addEventListener('click', () => {
    fileInput.click();
});

// ගොනුවක් තේරූ විට පණිවිඩ පෙට්ටියේ දැනුම් දීම
fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
        // සත්‍ය ගොනු හැසිරවීම සංකීර්ණ බැවින් මෙහිදී දැනුම් දීමක් පමණක් කරයි
        userInput.value = `[ගොනුව: ${fileInput.files[0].name}]`;
    }
});

// ඉතිහාස බොත්තම ක්ලික් කළ විට ඉතිහාසය පටවා නැවත පෙන්වීම
historyButton.addEventListener('click', () => {
    // chat-box එක හිස් කර නැවත ඉතිහාසය පටවයි
    chatBox.innerHTML = '';
    loadAndDisplayHistory();
});

// පිටුව පූරණය වූ වහාම ඉතිහාසය පටවයි
document.addEventListener('DOMContentLoaded', loadAndDisplayHistory);// (කේතයේ ඉහළ කොටස එලෙසම පවතී)

// Local Storage වෙතින් ඉතිහාසය පටවා පෙන්වීමට
function loadAndDisplayHistory() {
    const historyString = localStorage.getItem(CHAT_HISTORY_KEY);
    // (Local Storage කියවීමේ හා දර්ශනය කිරීමේ තර්කය එලෙසම පවතී)
    
    // ... (අතරමැදි කේතය) ...

    // මුල් පිළිගැනීමේ පණිවිඩය එක් කරයි (ඉතිහාසයක් නොමැති විට)
    if (!historyLoaded) {
        addMessage('ආයුබෝවන්! මම AK ai. ඔබගේ ප්‍රශ්නය කුමක්ද?', 'bot', false); // නම වෙනස් කරන ලදී
    }
    return historyLoaded;
}

// (කේතයේ ඉතිරි කොටස එලෙසම පවතී)