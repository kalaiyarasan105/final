from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import jwt
import bcrypt
from datetime import datetime, timedelta, UTC
import uuid
from transformers import (
    pipeline,
    AutoFeatureExtractor,
    AutoModelForImageClassification,
    AutoTokenizer,
    AutoModelForSequenceClassification
)
import torch
from PIL import Image
import io
import random

app = FastAPI()

# Add request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    print(f"Request: {request.method} {request.url}")
    print(f"Headers: {dict(request.headers)}")
    response = await call_next(request)
    print(f"Response status: {response.status_code}")
    return response

# CORS middleware - More permissive configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for now
    allow_credentials=False,  # Set to False when using allow_origins=["*"]
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Security
security = HTTPBearer()
SECRET_KEY = "your-secret-key-change-in-production"

# In-memory storage (replace with database in production)
users_db = {}
conversations_db = {}

# Pydantic models
class UserRegister(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class ConversationCreate(BaseModel):
    title: str = "New Conversation"

class User(BaseModel):
    id: str
    username: str
    email: str

class Conversation(BaseModel):
    id: str
    title: str
    user_id: str
    created_at: datetime
    messages: List[dict] = []

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(UTC) + timedelta(hours=24)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=["HS256"])
        user_id = payload.get("user_id")
        if user_id is None or user_id not in users_db:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Emotion Recognition API", "status": "running"}

# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(UTC).isoformat()}

# Test endpoint to verify API is working
@app.get("/test")
async def test_endpoint():
    return {
        "message": "API is working", 
        "users_count": len(users_db),
        "users": [{"username": u["username"], "email": u["email"]} for u in users_db.values()]
    }

# Authentication endpoints
@app.post("/auth/register")
async def register(user_data: UserRegister):
    try:
        print(f"Registration attempt for user: {user_data.username}")
        
        # Check if user exists
        for user in users_db.values():
            if user["username"] == user_data.username:
                print(f"Username {user_data.username} already exists")
                raise HTTPException(status_code=400, detail="Username already exists")
            if user["email"] == user_data.email:
                print(f"Email {user_data.email} already exists")
                raise HTTPException(status_code=400, detail="Email already exists")
        
        # Create new user
        user_id = str(uuid.uuid4())
        users_db[user_id] = {
            "id": user_id,
            "username": user_data.username,
            "email": user_data.email,
            "password": hash_password(user_data.password),
            "created_at": datetime.now(UTC)
        }
        
        print(f"User {user_data.username} registered successfully with ID: {user_id}")
        return {"message": "User created successfully", "success": True}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Registration error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")

@app.post("/auth/login")
async def login(credentials: UserLogin):
    try:
        print(f"Login attempt for user: {credentials.username}")
        print(f"Current users in database: {list(users_db.keys())}")
        
        # Find user
        user = None
        user_id = None
        for uid, u in users_db.items():
            print(f"Checking user: {u['username']}")
            if u["username"] == credentials.username:
                user = u
                user_id = uid
                break
        
        if not user:
            print(f"User {credentials.username} not found")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        print(f"User found: {user['username']}")
        print(f"Verifying password...")
        
        if not verify_password(credentials.password, user["password"]):
            print("Password verification failed")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        print("Password verified successfully")
        access_token = create_access_token(user_id)
        print(f"Access token created for user: {user_id}")
        
        return {"access_token": access_token, "token_type": "bearer"}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Login error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")

@app.get("/auth/me")
async def get_me(current_user_id: str = Depends(get_current_user)):
    user = users_db[current_user_id]
    return {
        "id": user["id"],
        "username": user["username"],
        "email": user["email"]
    }

# Conversation endpoints
@app.get("/conversations")
async def get_conversations(current_user_id: str = Depends(get_current_user)):
    user_conversations = [
        conv for conv in conversations_db.values() 
        if conv["user_id"] == current_user_id
    ]
    # Sort by updated_at (most recent first)
    user_conversations.sort(key=lambda x: x.get("updated_at", x["created_at"]), reverse=True)
    return user_conversations

@app.post("/conversations")
async def create_conversation(
    conversation_data: ConversationCreate,
    current_user_id: str = Depends(get_current_user)
):
    conversation_id = str(uuid.uuid4())
    conversation = {
        "id": conversation_id,
        "title": conversation_data.title,
        "user_id": current_user_id,
        "created_at": datetime.now(UTC),
        "updated_at": datetime.now(UTC),
        "messages": []
    }
    conversations_db[conversation_id] = conversation
    return conversation

@app.get("/conversations/{conversation_id}")
async def get_conversation(
    conversation_id: str,
    current_user_id: str = Depends(get_current_user)
):
    if conversation_id not in conversations_db:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    conversation = conversations_db[conversation_id]
    if conversation["user_id"] != current_user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return conversation

@app.delete("/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    current_user_id: str = Depends(get_current_user)
):
    if conversation_id not in conversations_db:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    conversation = conversations_db[conversation_id]
    if conversation["user_id"] != current_user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    del conversations_db[conversation_id]
    return {"message": "Conversation deleted"}

# ----------------------
# Load Models
# ----------------------

# Text emotion model
TEXT_MODEL = "bhadresh-savani/distilbert-base-uncased-emotion"
text_tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL)
text_model = AutoModelForSequenceClassification.from_pretrained(TEXT_MODEL)
text_pipeline = pipeline("text-classification", model=text_model, tokenizer=text_tokenizer, top_k=None)

# Face emotion model
FER_MODEL = "trpakov/vit-face-expression"
face_extractor = AutoFeatureExtractor.from_pretrained(FER_MODEL)
face_model = AutoModelForImageClassification.from_pretrained(FER_MODEL)

# Use GPU if available
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
face_model.to(device)
text_model.to(device)

print(f"✅ Device set to use {device}")

# ----------------------
# Enhanced Emotion Processing
# ----------------------

class EmotionProcessor:
    def __init__(self):
        self.emotion_history = {}
        self.confidence_threshold = 0.6
        self.conversation_context = {}  # Track conversation topics
        
    def fuse_multimodal_emotions(self, text_emotion, text_conf, face_emotion, face_conf, user_id=None):
        """Advanced emotion fusion with confidence weighting and context"""
        
        # If only one modality available
        if not text_emotion and face_emotion:
            return face_emotion, face_conf
        if text_emotion and not face_emotion:
            return text_emotion, text_conf
        if not text_emotion and not face_emotion:
            return "neutral", 0.5
            
        # Both modalities available - advanced fusion
        emotions = ["joy", "sadness", "anger", "fear", "surprise", "disgust", "neutral"]
        
        # Create emotion probability distribution
        text_probs = {e: 0.1 for e in emotions}  # Base probability
        face_probs = {e: 0.1 for e in emotions}
        
        text_probs[text_emotion] = text_conf
        face_probs[face_emotion] = face_conf
        
        # Dynamic weighting based on emotion type and confidence
        if text_conf > 0.8:  # High confidence text gets more weight
            text_weight = 0.75
        elif face_conf > 0.8:  # High confidence face gets more weight
            text_weight = 0.4
        else:
            text_weight = 0.6  # Default text preference
            
        face_weight = 1 - text_weight
        
        combined_probs = {}
        for emotion in emotions:
            combined_probs[emotion] = (text_probs[emotion] * text_weight + 
                                     face_probs[emotion] * face_weight)
        
        # Consider emotion history for temporal consistency
        if user_id and user_id in self.emotion_history:
            recent_emotions = self.emotion_history[user_id][-3:]  # Last 3 emotions
            for emotion in recent_emotions:
                if emotion in combined_probs:
                    combined_probs[emotion] *= 1.15  # Boost for consistency
        
        final_emotion = max(combined_probs, key=combined_probs.get)
        final_confidence = min(combined_probs[final_emotion], 0.99)  # Cap at 99%
        
        # Update emotion history
        if user_id:
            if user_id not in self.emotion_history:
                self.emotion_history[user_id] = []
            self.emotion_history[user_id].append(final_emotion)
            if len(self.emotion_history[user_id]) > 15:  # Keep last 15
                self.emotion_history[user_id] = self.emotion_history[user_id][-15:]
        
        return final_emotion, final_confidence
    
    def update_conversation_context(self, user_id, user_text):
        """Track conversation topics and context"""
        if not user_id or not user_text:
            return
            
        if user_id not in self.conversation_context:
            self.conversation_context[user_id] = {
                "topics": [],
                "keywords": [],
                "conversation_length": 0
            }
        
        # Extract topics and keywords
        text_lower = user_text.lower()
        
        # Topic detection
        work_words = ["work", "job", "boss", "colleague", "office", "meeting", "project"]
        relationship_words = ["friend", "family", "boyfriend", "girlfriend", "mom", "dad"]
        health_words = ["tired", "sick", "healthy", "exercise", "sleep", "stress"]
        achievement_words = ["won", "achieved", "passed", "got", "finished", "succeeded"]
        
        if any(word in text_lower for word in work_words):
            self.conversation_context[user_id]["topics"].append("work")
        if any(word in text_lower for word in relationship_words):
            self.conversation_context[user_id]["topics"].append("relationships")
        if any(word in text_lower for word in health_words):
            self.conversation_context[user_id]["topics"].append("health")
        if any(word in text_lower for word in achievement_words):
            self.conversation_context[user_id]["topics"].append("achievement")
        
        # Keep only recent topics (last 10)
        self.conversation_context[user_id]["topics"] = self.conversation_context[user_id]["topics"][-10:]
        self.conversation_context[user_id]["conversation_length"] += 1
    
    def get_conversation_context(self, user_id):
        """Get conversation context for response generation"""
        if user_id not in self.conversation_context:
            return None
        return self.conversation_context[user_id]
    
    def get_emotion_intensity(self, emotion, confidence):
        """Classify emotion intensity based on confidence with more nuanced levels"""
        if confidence > 0.85:
            return "high"
        elif confidence > 0.65:
            return "medium"
        else:
            return "low"
    
    def detect_emotion_patterns(self, user_id):
        """Analyze user's emotion patterns over time with enhanced detection"""
        if user_id not in self.emotion_history:
            return None
            
        history = self.emotion_history[user_id]
        if len(history) < 3:
            return None
            
        # Enhanced pattern detection
        recent_history = history[-7:]  # Last 7 emotions
        very_recent = history[-3:]     # Last 3 emotions
        
        # Count emotion frequencies
        emotion_counts = {}
        for emotion in recent_history:
            emotion_counts[emotion] = emotion_counts.get(emotion, 0) + 1
        
        # Detect patterns
        dominant_emotion = max(emotion_counts, key=emotion_counts.get) if emotion_counts else "neutral"
        
        # Trend analysis
        positive_emotions = ["joy", "surprise"]
        negative_emotions = ["sadness", "anger", "fear", "disgust"]
        
        recent_positive = sum(1 for e in very_recent if e in positive_emotions)
        recent_negative = sum(1 for e in very_recent if e in negative_emotions)
        
        # More nuanced trend detection
        if recent_positive >= 2:
            trend = "improving"
        elif recent_negative >= 2:
            trend = "concerning"
        elif len(set(very_recent)) == 1 and very_recent[0] in negative_emotions:
            trend = "stuck"  # Same negative emotion repeatedly
        else:
            trend = "stable"
        
        # Emotional volatility
        volatility = len(set(recent_history)) / len(recent_history) if recent_history else 0
        
        patterns = {
            "dominant_emotion": dominant_emotion,
            "emotion_stability": volatility < 0.6,  # Low volatility = stable
            "recent_trend": trend,
            "volatility": volatility,
            "conversation_length": len(history)
        }
        
        return patterns

# Initialize with permanent test users for dashboard
test_user_id = str(uuid.uuid4())
users_db[test_user_id] = {
    "id": test_user_id,
    "username": "kalai",
    "email": "lokesh@gmail.com", 
    "password": hash_password("123"),  # Simple password
    "created_at": datetime.now(UTC)
}
print(f"Test user created: kalai with password '123' and ID: {test_user_id}")

# Also create user with common passwords for testing
test_user_id2 = str(uuid.uuid4())
users_db[test_user_id2] = {
    "id": test_user_id2,
    "username": "test",
    "email": "test@gmail.com", 
    "password": hash_password("test"),
    "created_at": datetime.now(UTC)
}
print(f"Test user created: test with password 'test' and ID: {test_user_id2}")

# Create permanent dashboard chat user
dashboard_user_id = str(uuid.uuid4())
users_db[dashboard_user_id] = {
    "id": dashboard_user_id,
    "username": "dashboard",
    "email": "dashboard@emotichat.com", 
    "password": hash_password("dashboard123"),
    "created_at": datetime.now(UTC)
}
print(f"Permanent dashboard user created: dashboard with password 'dashboard123' and ID: {dashboard_user_id}")

# Create a sample conversation for the dashboard user with some sample data
dashboard_conv_id = str(uuid.uuid4())
conversations_db[dashboard_conv_id] = {
    "id": dashboard_conv_id,
    "title": "Welcome Chat",
    "user_id": dashboard_user_id,
    "created_at": datetime.now(UTC),
    "updated_at": datetime.now(UTC),
    "messages": [
        {
            "id": str(uuid.uuid4()),
            "content": "Hello! I'm excited to try this emotion recognition chatbot!",
            "is_user_message": True,
            "text_emotion": "joy",
            "text_confidence": 0.85,
            "face_emotion": "joy",
            "face_confidence": 0.78,
            "final_emotion": "joy",
            "final_confidence": 0.82,
            "emotion_intensity": "high",
            "timestamp": datetime.now(UTC).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "content": "That's wonderful! I can feel your excitement and joy. What's got you so enthusiastic about trying this out?",
            "is_user_message": False,
            "timestamp": datetime.now(UTC).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "content": "I'm working on a project and this could really help me understand emotions better.",
            "is_user_message": True,
            "text_emotion": "neutral",
            "text_confidence": 0.65,
            "final_emotion": "neutral",
            "final_confidence": 0.65,
            "emotion_intensity": "medium",
            "timestamp": datetime.now(UTC).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "content": "That sounds like a fascinating project! Tell me more about what you're working on and how emotion recognition fits into it.",
            "is_user_message": False,
            "timestamp": datetime.now(UTC).isoformat()
        }
    ]
}

# Initialize emotion processor
emotion_processor = EmotionProcessor()
# ----------------------
# Advanced Response Generation
# ----------------------

class ResponseGenerator:
    def __init__(self):
        self.conversational_responses = {
            "joy": {
                "high": [
                    "Wow, you're absolutely glowing! What's got you so excited?",
                    "I can feel that amazing energy! Tell me more about what's making you so happy",
                    "Your joy is contagious! What's the story behind that big smile?",
                    "Something incredible must have happened... spill the details!",
                    "You look like you're on cloud nine! What's the celebration about?"
                ],
                "medium": [
                    "You seem pretty upbeat today! What's putting you in such a good mood?",
                    "I can see you're feeling positive... what's been going well for you?",
                    "There's definitely some happiness there! Care to share what's brightening your day?",
                    "You've got that content look... what's been making you smile lately?",
                    "Something good must be happening in your world... want to talk about it?"
                ],
                "low": [
                    "I'm picking up some good vibes... what's on your mind?",
                    "You seem to be in a decent headspace... how's your day treating you?",
                    "There's a hint of positivity there... anything particular making you feel good?",
                    "You look fairly content... what's been happening with you?",
                    "I sense some quiet happiness... want to share what's going on?"
                ]
            },
            "sadness": {
                "high": [
                    "Hey... I can see you're really struggling right now. What's weighing so heavily on you?",
                    "You look like you're carrying something really difficult... want to talk about it?",
                    "I can feel how much pain you're in... I'm here to listen, what's going on?",
                    "Something's really got you down... you don't have to go through this alone",
                    "You seem overwhelmed... sometimes it helps just to get it out, you know?"
                ],
                "medium": [
                    "You're looking a bit down today... what's been bothering you?",
                    "I can see something's not quite right... want to share what's on your mind?",
                    "You seem like you've got some heavy thoughts... care to talk about them?",
                    "Something's clearly troubling you... I'm here if you need to vent",
                    "You look like you could use someone to talk to... what's going on?"
                ],
                "low": [
                    "You seem a little off today... everything okay?",
                    "I'm sensing some melancholy... what's got you feeling this way?",
                    "You look like something's on your mind... want to share?",
                    "There's a touch of sadness there... rough day?",
                    "You seem contemplative... penny for your thoughts?"
                ]
            },
            "anger": {
                "high": [
                    "Whoa, you're really fired up about something! What's got you so heated?",
                    "I can see you're absolutely furious... what happened?",
                    "You look like you're about to explode... want to tell me what's wrong?",
                    "Something's really pushed your buttons... I'm listening",
                    "You're clearly livid about something... let it out, what's going on?"
                ],
                "medium": [
                    "You seem pretty frustrated... what's been getting under your skin?",
                    "I can tell something's really annoying you... care to vent about it?",
                    "You look irritated... what's been pushing your patience today?",
                    "Something's clearly bothering you... want to talk through it?",
                    "You seem agitated... what's been grinding your gears?"
                ],
                "low": [
                    "You look a bit annoyed... something rubbing you the wrong way?",
                    "I'm picking up some irritation... what's bugging you?",
                    "You seem slightly on edge... everything alright?",
                    "There's a hint of frustration there... what's up?",
                    "You look like something's gotten to you... want to talk about it?"
                ]
            },
            "fear": {
                "high": [
                    "You look really scared about something... what's got you so worried?",
                    "I can see you're genuinely frightened... want to talk about what's scaring you?",
                    "You seem terrified... I'm here, what's making you feel so anxious?",
                    "Something's really got you spooked... you're safe here, what is it?",
                    "You look like you're in panic mode... take a breath, what's happening?"
                ],
                "medium": [
                    "You seem pretty anxious about something... what's on your mind?",
                    "I can tell you're worried... want to share what's concerning you?",
                    "You look nervous... what's been keeping you up at night?",
                    "Something's clearly making you uneasy... care to talk about it?",
                    "You seem apprehensive... what's got you feeling this way?"
                ],
                "low": [
                    "You look a little worried... something on your mind?",
                    "I'm sensing some concern... what's bothering you?",
                    "You seem slightly anxious... everything okay?",
                    "There's a touch of worry there... want to share?",
                    "You look like something's nagging at you... what is it?"
                ]
            },
            "surprise": {
                "high": [
                    "Holy cow! You look absolutely shocked! What just happened?",
                    "Your face says it all - something incredible just went down! Spill!",
                    "You look like you've seen a ghost! What caught you so off guard?",
                    "Wow, you're completely stunned! What's the big news?",
                    "You look like someone just dropped a bombshell on you... what is it?"
                ],
                "medium": [
                    "You seem pretty surprised by something... what's the scoop?",
                    "I can see something caught you off guard... what happened?",
                    "You look taken aback... what's the unexpected news?",
                    "Something clearly surprised you... care to share?",
                    "You've got that 'didn't see that coming' look... what's up?"
                ],
                "low": [
                    "You seem mildly surprised... something unexpected happen?",
                    "I'm picking up some surprise... what caught your attention?",
                    "You look slightly taken aback... what's new?",
                    "There's a hint of surprise there... what's going on?",
                    "You seem caught off guard by something... want to share?"
                ]
            },
            "disgust": {
                "high": [
                    "Ugh, you look absolutely revolted! What's got you so grossed out?",
                    "You look like you just encountered something really unpleasant... what was it?",
                    "That's a strong reaction! What's making you feel so disgusted?",
                    "You seem really put off by something... want to tell me what it was?",
                    "Yikes, you look like you need to wash that experience away... what happened?"
                ],
                "medium": [
                    "You seem pretty bothered by something... what's not sitting right with you?",
                    "I can see something's rubbing you the wrong way... what is it?",
                    "You look like something left a bad taste... want to talk about it?",
                    "Something's clearly not agreeing with you... care to share?",
                    "You seem disturbed by something... what's got you feeling this way?"
                ],
                "low": [
                    "You look slightly put off... something not quite right?",
                    "I'm sensing some distaste... what's bothering you?",
                    "You seem a bit uncomfortable... what's up?",
                    "There's a hint of displeasure there... want to share?",
                    "You look like something's not sitting well... what is it?"
                ]
            },
            "neutral": {
                "high": [
                    "You seem really centered today... what's keeping you so balanced?",
                    "You've got that zen vibe going... how are you feeling right now?",
                    "You look completely at peace... what's your secret?",
                    "You seem really grounded... what's on your mind today?",
                    "You've got that calm energy... how's life treating you?"
                ],
                "medium": [
                    "You seem pretty chill... how's your day going?",
                    "You look fairly relaxed... what's been happening with you?",
                    "You've got a steady vibe... how are you doing?",
                    "You seem composed... what's new in your world?",
                    "You look content... how are things?"
                ],
                "low": [
                    "You seem... well, just okay... how are you really feeling?",
                    "Hard to read you today... what's going through your mind?",
                    "You've got that poker face on... how are you actually doing?",
                    "You seem neutral... but what's really going on inside?",
                    "Can't quite tell how you're feeling... want to fill me in?"
                ]
            }
        }
        
        # Follow-up questions based on context
        self.follow_up_questions = {
            "work": [
                "Is this work-related?", "How's the job situation?", "Workplace drama?", 
                "Boss troubles?", "New project stress?", "Deadline pressure?"
            ],
            "relationship": [
                "Relationship stuff?", "Family drama?", "Friend issues?", 
                "Dating life?", "Someone special?", "Social situation?"
            ],
            "personal": [
                "Personal growth?", "Health concerns?", "Life changes?", 
                "Future plans?", "Past memories?", "Self-reflection?"
            ],
            "achievement": [
                "Did you accomplish something?", "Reach a goal?", "Get recognition?", 
                "Learn something new?", "Overcome a challenge?", "Make progress?"
            ]
        }
        
        # Contextual conversation starters
        self.conversation_starters = [
            "Tell me more...", "What's the backstory?", "How did that make you feel?",
            "What happened next?", "How are you dealing with it?", "What's your take on it?",
            "Want to dive deeper?", "What's really going on?", "How long has this been happening?",
            "What's your gut feeling?", "How are you processing this?", "What's next for you?"
        ]
    
    def generate_response(self, emotion, confidence, user_text="", emotion_patterns=None, conversation_context=None):
        """Generate natural, conversational response with enhanced context awareness"""
        
        intensity = emotion_processor.get_emotion_intensity(emotion, confidence)
        
        # Check for concerning patterns first
        if emotion_patterns:
            if emotion_patterns["recent_trend"] == "concerning" and emotion_patterns["emotion_stability"]:
                if emotion in ["sadness", "anger", "fear"]:
                    return self._get_supportive_intervention(emotion, conversation_context)
            elif emotion_patterns["recent_trend"] == "stuck":
                return self._get_pattern_breaking_response(emotion)
            elif emotion_patterns["recent_trend"] == "improving":
                return random.choice([
                    "I'm noticing your mood's been getting better... what's been helping?",
                    "You seem to be bouncing back... what's been working for you?",
                    "Things are looking up for you... want to share what changed?"
                ])
        
        # Get base conversational response
        if emotion in self.conversational_responses and intensity in self.conversational_responses[emotion]:
            base_response = random.choice(self.conversational_responses[emotion][intensity])
            
            # Add contextual follow-up based on user text and conversation history
            if user_text:
                context_question = self._get_contextual_question(user_text.lower(), conversation_context)
                if context_question and random.random() > 0.4:  # 60% chance to add context
                    base_response += f" {context_question}"
            
            # Add conversation continuity (20% chance)
            if conversation_context and random.random() > 0.8:
                continuity = self._get_conversation_continuity(conversation_context)
                if continuity:
                    base_response += f" {continuity}"
            
            # Sometimes add conversation starter (25% chance)
            if random.random() > 0.75:
                starter = random.choice(self.conversation_starters)
                base_response += f" {starter}"
            
            return base_response
        
        # Fallback conversational response
        fallbacks = [
            "I'm here and listening... what's really going on with you?",
            "You've got my attention... want to share what's on your mind?",
            "I'm picking up on something... care to tell me more?",
            "Something's clearly happening... I'm all ears",
            "You seem like you've got something to say... go for it"
        ]
        return random.choice(fallbacks)
    
    def _get_contextual_question(self, text, conversation_context=None):
        """Get contextual follow-up question based on text content and conversation history"""
        
        work_keywords = ["work", "job", "boss", "colleague", "office", "meeting", "project", "deadline", "career"]
        relationship_keywords = ["friend", "family", "boyfriend", "girlfriend", "partner", "mom", "dad", "sibling"]
        achievement_keywords = ["got", "achieved", "won", "passed", "finished", "completed", "succeeded"]
        personal_keywords = ["feel", "think", "believe", "hope", "dream", "worry", "stress"]
        
        # Check conversation history for recurring topics
        if conversation_context and conversation_context["topics"]:
            recent_topics = conversation_context["topics"][-3:]  # Last 3 topics
            if "work" in recent_topics and any(word in text for word in work_keywords):
                return "Still dealing with work stuff?"
            elif "relationships" in recent_topics and any(word in text for word in relationship_keywords):
                return "More relationship things going on?"
        
        # Standard contextual questions
        if any(word in text for word in work_keywords):
            return random.choice(self.follow_up_questions["work"])
        elif any(word in text for word in relationship_keywords):
            return random.choice(self.follow_up_questions["relationship"])
        elif any(word in text for word in achievement_keywords):
            return random.choice(self.follow_up_questions["achievement"])
        elif any(word in text for word in personal_keywords):
            return random.choice(self.follow_up_questions["personal"])
        
        return None
    
    def _get_conversation_continuity(self, conversation_context):
        """Add conversation continuity based on chat history"""
        if not conversation_context:
            return None
            
        length = conversation_context.get("conversation_length", 0)
        topics = conversation_context.get("topics", [])
        
        if length > 5:
            return "We've been chatting for a bit now..."
        elif len(set(topics)) > 2:
            return "You've got a lot going on..."
        
        return None
    
    def _get_pattern_breaking_response(self, emotion):
        """Get response to help break negative emotion patterns"""
        
        pattern_breakers = {
            "sadness": [
                "You've been stuck in this sadness for a while... want to try shifting focus to something different?",
                "I notice you keep coming back to feeling down... maybe we can explore what might help lift your spirits?",
                "This sadness seems to be lingering... what do you think might help you move through it?"
            ],
            "anger": [
                "You've been carrying this anger... want to talk about what might help you release some of it?",
                "This frustration keeps coming up... maybe we can work on some ways to channel it differently?",
                "You seem stuck in this angry space... what do you think might help you find some peace?"
            ],
            "fear": [
                "This anxiety keeps showing up... want to explore what might help you feel more grounded?",
                "You've been in this worried state... maybe we can talk about some ways to find calm?",
                "This fear seems persistent... what do you think might help you feel more secure?"
            ]
        }
        
        return random.choice(pattern_breakers.get(emotion, [
            "You seem to be in a bit of a pattern... want to talk about mixing things up?"
        ]))
    
    def _get_supportive_intervention(self, emotion, conversation_context=None):
        """Get supportive intervention for concerning patterns with context"""
        
        # Enhanced interventions based on conversation context
        if conversation_context and conversation_context.get("topics"):
            topics = conversation_context["topics"]
            if "work" in topics:
                work_interventions = {
                    "sadness": "Work's been really getting you down lately... want to talk about what's making it so tough?",
                    "anger": "Work seems to be a major source of frustration for you... what's been the biggest challenge?",
                    "fear": "Work's been causing you a lot of anxiety... what aspects are worrying you most?"
                }
                if emotion in work_interventions:
                    return work_interventions[emotion]
        
        # Standard interventions
        interventions = {
            "sadness": [
                "I've noticed you've been feeling down lately... want to talk about what's been going on?",
                "You've been carrying some heavy emotions... I'm here if you need to process them",
                "It seems like you're going through a tough time... how can I support you right now?"
            ],
            "anger": [
                "I can see you've been frustrated about things lately... what's been building up?",
                "You seem to be dealing with a lot of irritation... want to work through what's bothering you?",
                "There's been some anger brewing... sometimes it helps to talk it out"
            ],
            "fear": [
                "I notice you've been anxious about things... what's been weighing on your mind?",
                "You seem to be dealing with some worries... want to share what's been concerning you?",
                "There's been some fear there... you don't have to face it alone"
            ]
        }
        
        return random.choice(interventions.get(emotion, [
            "I've been noticing some patterns in how you're feeling... want to talk about what's going on?"
        ]))

# Initialize response generator
response_generator = ResponseGenerator()
# ----------------------
# Enhanced Prediction Endpoints
# ----------------------
@app.post("/predict")
async def predict_emotion(
    text: str = Form(None),
    image: UploadFile = File(None),
    conversation_id: str = Form(None),
    current_user_id: str = Depends(get_current_user)
):
    text_emotion, text_confidence = None, None
    face_emotion, face_confidence = None, None

    # --- Text emotion ---
    if text:
        text_results = text_pipeline(text)[0]  # list of dicts
        best = max(text_results, key=lambda x: x["score"])
        text_emotion = best["label"].lower()
        text_confidence = float(best["score"])

    # --- Face emotion ---
    if image:
        img_bytes = await image.read()
        img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
        inputs = face_extractor(images=img, return_tensors="pt").to(device)

        with torch.no_grad():
            outputs = face_model(**inputs)
            probs = torch.softmax(outputs.logits, dim=1)[0]
            pred_idx = probs.argmax().item()
            face_emotion = face_model.config.id2label[pred_idx].lower()
            face_confidence = float(probs[pred_idx].item())

    # --- Enhanced emotion fusion ---
    final_emotion, final_confidence = emotion_processor.fuse_multimodal_emotions(
        text_emotion, text_confidence, face_emotion, face_confidence, current_user_id
    )
    
    # --- Update conversation context ---
    if text:
        emotion_processor.update_conversation_context(current_user_id, text)
    
    # --- Get emotion patterns and conversation context ---
    emotion_patterns = emotion_processor.detect_emotion_patterns(current_user_id)
    conversation_context = emotion_processor.get_conversation_context(current_user_id)
    
    # --- Generate intelligent response ---
    bot_response = response_generator.generate_response(
        final_emotion, final_confidence, text or "", emotion_patterns, conversation_context
    )

    # --- Save to conversation if provided ---
    if conversation_id and conversation_id in conversations_db:
        conversation = conversations_db[conversation_id]
        if conversation["user_id"] == current_user_id:
            # Add user message
            user_message = {
                "id": str(uuid.uuid4()),
                "content": text or "[Image]",
                "is_user_message": True,
                "text_emotion": text_emotion,
                "text_confidence": text_confidence,
                "face_emotion": face_emotion,
                "face_confidence": face_confidence,
                "final_emotion": final_emotion,
                "final_confidence": final_confidence,
                "emotion_intensity": emotion_processor.get_emotion_intensity(final_emotion, final_confidence),
                "timestamp": datetime.now(UTC).isoformat()
            }
            
            # Add bot response message
            bot_message = {
                "id": str(uuid.uuid4()),
                "content": bot_response,
                "is_user_message": False,
                "timestamp": datetime.now(UTC).isoformat()
            }
            
            conversation["messages"].extend([user_message, bot_message])
            conversation["updated_at"] = datetime.now(UTC)

    return {
        "text_emotion": text_emotion,
        "text_confidence": text_confidence,
        "face_emotion": face_emotion,
        "face_confidence": face_confidence,
        "final_emotion": final_emotion,
        "final_confidence": final_confidence,
        "emotion_intensity": emotion_processor.get_emotion_intensity(final_emotion, final_confidence),
        "bot_response": bot_response,
        "emotion_patterns": emotion_patterns
    }

# Legacy endpoint for backward compatibility (simplified version)
@app.post("/predict_multimodal")
async def predict_multimodal_legacy(
    text: str = Form(None),
    image: UploadFile = File(None)
):
    text_emotion, text_confidence = None, None
    face_emotion, face_confidence = None, None

    # --- Text emotion ---
    if text:
        text_results = text_pipeline(text)[0]
        best = max(text_results, key=lambda x: x["score"])
        text_emotion = best["label"].lower()
        text_confidence = float(best["score"])

    # --- Face emotion ---
    if image:
        img_bytes = await image.read()
        img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
        inputs = face_extractor(images=img, return_tensors="pt").to(device)

        with torch.no_grad():
            outputs = face_model(**inputs)
            probs = torch.softmax(outputs.logits, dim=1)[0]
            pred_idx = probs.argmax().item()
            face_emotion = face_model.config.id2label[pred_idx].lower()
            face_confidence = float(probs[pred_idx].item())

    # --- Enhanced emotion fusion (without user tracking) ---
    final_emotion, final_confidence = emotion_processor.fuse_multimodal_emotions(
        text_emotion, text_confidence, face_emotion, face_confidence
    )
    
    # --- Generate response ---
    bot_response = response_generator.generate_response(
        final_emotion, final_confidence, text or ""
    )

    return {
        "text_emotion": text_emotion,
        "text_confidence": text_confidence,
        "face_emotion": face_emotion,
        "face_confidence": face_confidence,
        "final_emotion": final_emotion,
        "final_confidence": final_confidence,
        "emotion_intensity": emotion_processor.get_emotion_intensity(final_emotion, final_confidence),
        "bot_response": bot_response
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)