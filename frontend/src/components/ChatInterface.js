import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { conversationAPI } from '../api/conversations';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import styled from 'styled-components';
import SharedSidebar from './SharedSidebar';
import { Camera, Send, User, Bot, Plus, Trash2 } from 'lucide-react';
import EmotionAnalytics from './EmotionAnalytics';

const Container = styled.div`
  display: flex;
  height: 100vh;
  background: #f5f7fa;
`;

const ConversationsSidebar = styled.div`
  width: 300px;
  margin-left: 250px;
  background: white;
  border-right: 1px solid #e1e5e9;
  display: flex;
  flex-direction: column;
`;

const SidebarHeader = styled.div`
  padding: 20px;
  border-bottom: 1px solid #e1e5e9;
  display: flex;
  justify-content: center;
  align-items: center;
`;

const ConversationsTitle = styled.h3`
  margin: 0;
  color: #333;
  font-size: 1.1rem;
  font-weight: 600;
`;

const ConversationsList = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 10px;
`;

const ConversationItem = styled.div`
  padding: 12px;
  margin-bottom: 5px;
  border-radius: 10px;
  cursor: pointer;
  background: ${props => props.active ? '#667eea' : 'transparent'};
  color: ${props => props.active ? 'white' : '#333'};
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  &:hover {
    background: ${props => props.active ? '#667eea' : '#f0f0f0'};
  }
`;

const ConversationInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const ConversationTitle = styled.div`
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ConversationDate = styled.div`
  font-size: 0.75rem;
  opacity: 0.7;
`;

const DeleteButton = styled.button`
  background: none;
  border: none;
  color: ${props => props.active ? 'rgba(255,255,255,0.7)' : '#999'};
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  
  &:hover {
    background: rgba(255,255,255,0.1);
  }
`;

const NewConversationButton = styled.button`
  width: 100%;
  background: #667eea;
  color: white;
  border: none;
  padding: 12px;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 10px;
  font-weight: 600;
  
  &:hover {
    background: #5a6fd8;
  }
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow-y: auto;
`;

const ChatHeader = styled.div`
  padding: 20px;
  background: white;
  border-bottom: 1px solid #e1e5e9;
  display: flex;
  justify-content: center;
  align-items: center;
`;

const ChatTitle = styled.h2`
  margin: 0;
  color: #333;
`;

const ChatArea = styled.div`
  flex: 1;
  display: flex;
  gap: 20px;
  padding: 20px;
  align-items: flex-start;
`;

const MessagesPanel = styled.div`
  background: white;
  border-radius: 15px;
  overflow: hidden;
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  min-height: 400px;
`;

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
`;

const Message = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  ${props => props.isUser && 'flex-direction: row-reverse;'}
`;

const MessageBubble = styled.div`
  max-width: 70%;
  padding: 15px 20px;
  border-radius: 20px;
  background: ${props => props.isUser ? '#667eea' : '#f0f0f0'};
  color: ${props => props.isUser ? 'white' : '#333'};
  word-wrap: break-word;
`;

const MessageIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: ${props => props.isUser ? '#667eea' : '#e1e5e9'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.isUser ? 'white' : '#666'};
  flex-shrink: 0;
`;

const EmotionInfo = styled.div`
  margin-top: 10px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  font-size: 0.9em;
`;

const EmotionMeter = styled.div`
  margin-top: 8px;
  padding: 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  border-left: 4px solid ${props => props.color || '#667eea'};
`;

const IntensityBadge = styled.span`
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.8em;
  font-weight: 600;
  background: ${props => 
    props.intensity === 'high' ? '#ff6b6b' :
    props.intensity === 'medium' ? '#ffa726' : '#66bb6a'
  };
  color: white;
  margin-left: 8px;
`;

const InputPanel = styled.div`
  padding: 20px;
  border-top: 1px solid #e1e5e9;
  background: white;
`;

const InputContainer = styled.div`
  display: flex;
  gap: 10px;
  align-items: flex-end;
`;

const TextInput = styled.textarea`
  flex: 1;
  padding: 15px;
  border: 2px solid #e1e5e9;
  border-radius: 15px;
  resize: none;
  min-height: 50px;
  max-height: 120px;
  font-family: inherit;
  font-size: 16px;
  
  &:focus {
    outline: none;
    border-color: #667eea;
  }
`;

const ActionButton = styled.button`
  width: 50px;
  height: 50px;
  border: none;
  border-radius: 50%;
  background: #667eea;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:hover {
    background: #5a6fd8;
  }
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const WebcamPanel = styled.div`
  width: 350px;
  background: white;
  border-radius: 15px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  position: sticky;
  top: 20px;
  height: fit-content;
  align-self: flex-start;
`;

const WebcamContainer = styled.div`
  border-radius: 15px;
  overflow: hidden;
  background: #f0f0f0;
  position: relative;
  min-height: 240px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ChatInterface = () => {
  const webcamRef = useRef(null);
  const [userText, setUserText] = useState('');
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const { user } = useAuth();

  // Auto-initialize camera and load conversations on component mount
  useEffect(() => {
    const initCamera = async () => {
      await requestCameraPermission();
      
      // If camera failed, retry once after a short delay
      if (!cameraReady && !cameraError) {
        setTimeout(() => {
          requestCameraPermission();
        }, 1000);
      }
    };
    
    initCamera();
    loadConversations();
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const data = await conversationAPI.getConversations();
      setConversations(data);
      
      // If no current conversation and conversations exist, select the first one
      if (data.length > 0 && !currentConversation) {
        await selectConversation(data[0]);
      } else if (data.length === 0) {
        // Create a welcome conversation if none exist
        await createNewConversation();
      }
    } catch (error) {
      toast.error('Failed to load conversations');
      console.error('Load conversations error:', error);
    }
  }, [currentConversation]);

  const createNewConversation = async () => {
    try {
      const newConv = await conversationAPI.createConversation('New Chat');
      setConversations(prev => [newConv, ...prev]);
      setCurrentConversation(newConv);
      setMessages([{
        id: 'welcome-' + Date.now(),
        content: 'Hello! I\'m your emotion recognition chatbot. I can analyze your emotions through text and facial expressions. Try typing a message or use your camera!',
        is_user_message: false,
        created_at: new Date().toISOString(),
      }]);
    } catch (error) {
      toast.error('Failed to create conversation');
      console.error('Create conversation error:', error);
    }
  };

  const selectConversation = async (conv) => {
    try {
      setCurrentConversation(conv);
      const fullConv = await conversationAPI.getConversation(conv.id);
      setMessages(fullConv.messages || []);
    } catch (error) {
      toast.error('Failed to load conversation');
      console.error('Select conversation error:', error);
    }
  };

  const deleteConversation = async (convId, event) => {
    event.stopPropagation(); // Prevent selecting the conversation
    
    try {
      await conversationAPI.deleteConversation(convId);
      
      // Remove from local state
      const updatedConversations = conversations.filter(conv => conv.id !== convId);
      setConversations(updatedConversations);
      
      // If deleted conversation was current, select another or create new
      if (currentConversation?.id === convId) {
        if (updatedConversations.length > 0) {
          await selectConversation(updatedConversations[0]);
        } else {
          await createNewConversation();
        }
      }
      
      toast.success('Conversation deleted');
    } catch (error) {
      toast.error('Failed to delete conversation');
      console.error('Delete conversation error:', error);
    }
  };

  const handleCameraError = (error) => {
    console.error('Camera error:', error);
    setCameraError('Camera not available');
    setCameraReady(false);
  };

  const handleCameraReady = () => {
    console.log('Camera ready');
    setCameraError(null);
    setCameraReady(true);
  };

  const requestCameraPermission = async () => {
    try {
      // Test camera access with better constraints
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 320 },
          height: { ideal: 240 }
        } 
      });
      
      // Stop the test stream immediately
      stream.getTracks().forEach(track => track.stop());
      
      // Camera is available, let Webcam component handle it
      setCameraError(null);
      
    } catch (error) {
      console.error('Camera permission error:', error);
      setCameraError('Camera access denied');
      setCameraReady(false);
    }
  };

  const sendMessage = async () => {
    if (!userText.trim() && !webcamRef.current) return;
    if (!currentConversation) {
      await createNewConversation();
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      
      if (userText.trim()) {
        formData.append('text', userText);
      }
      
      // Try camera for image capture
      if (webcamRef.current && cameraReady) {
        const imageSrc = webcamRef.current.getScreenshot();
        if (imageSrc) {
          const blob = await (await fetch(imageSrc)).blob();
          formData.append('image', blob, 'frame.jpg');
        }
      }

      formData.append('conversation_id', currentConversation.id);

      // Use the authenticated endpoint
      await conversationAPI.predictEmotion(formData);
      
      // Reload the conversation to get updated messages
      await selectConversation(currentConversation);
      
      setUserText('');
      
      // Refresh conversations list to update last message time
      loadConversations();
      
    } catch (error) {
      toast.error('Failed to send message');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <Container>
      <SharedSidebar />
      
      <ConversationsSidebar>
        <SidebarHeader>
          <ConversationsTitle>Conversations</ConversationsTitle>
        </SidebarHeader>
        
        <NewConversationButton onClick={createNewConversation}>
          <Plus size={18} />
          New Chat
        </NewConversationButton>
        
        <ConversationsList>
          {conversations.map((conv) => (
            <ConversationItem
              key={conv.id}
              active={currentConversation?.id === conv.id}
              onClick={() => selectConversation(conv)}
            >
              <ConversationInfo>
                <ConversationTitle>
                  {conv.title}
                </ConversationTitle>
                <ConversationDate>
                  {new Date(conv.created_at).toLocaleDateString()}
                </ConversationDate>
              </ConversationInfo>
              <DeleteButton 
                active={currentConversation?.id === conv.id}
                onClick={(e) => deleteConversation(conv.id, e)}
                title="Delete conversation"
              >
                <Trash2 size={14} />
              </DeleteButton>
            </ConversationItem>
          ))}
        </ConversationsList>
      </ConversationsSidebar>

      <MainContent>
        <ChatHeader>
          <ChatTitle>
            {currentConversation?.title || 'Emotion Recognition Chat'}
          </ChatTitle>
        </ChatHeader>

        <ChatArea>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <EmotionAnalytics messages={messages} />
              
              <MessagesPanel>
              <MessagesContainer>
              {messages.map((message) => (
                <Message key={message.id} isUser={message.is_user_message}>
                  <MessageIcon isUser={message.is_user_message}>
                    {message.is_user_message ? <User size={20} /> : <Bot size={20} />}
                  </MessageIcon>
                  <MessageBubble isUser={message.is_user_message}>
                    {message.content}
                    {message.is_user_message && (message.final_emotion || message.text_emotion || message.face_emotion) && (
                      <EmotionInfo>
                        {message.final_emotion && (
                          <EmotionMeter color={
                            message.final_emotion === 'joy' ? '#4caf50' :
                            message.final_emotion === 'sadness' ? '#2196f3' :
                            message.final_emotion === 'anger' ? '#f44336' :
                            message.final_emotion === 'fear' ? '#ff9800' :
                            message.final_emotion === 'surprise' ? '#9c27b0' :
                            message.final_emotion === 'disgust' ? '#795548' : '#607d8b'
                          }>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <strong>Final: {message.final_emotion}</strong>
                              <IntensityBadge intensity={message.emotion_intensity}>
                                {message.emotion_intensity}
                              </IntensityBadge>
                            </div>
                            <div style={{ fontSize: '0.85em', marginTop: '4px', opacity: 0.9 }}>
                              Confidence: {(message.final_confidence * 100).toFixed(1)}%
                            </div>
                          </EmotionMeter>
                        )}
                        
                        {(message.text_emotion || message.face_emotion) && (
                          <div style={{ marginTop: '8px', fontSize: '0.85em', opacity: 0.8 }}>
                            {message.text_emotion && (
                              <div>📝 Text: {message.text_emotion} ({(message.text_confidence * 100).toFixed(1)}%)</div>
                            )}
                            {message.face_emotion && (
                              <div>😊 Face: {message.face_emotion} ({(message.face_confidence * 100).toFixed(1)}%)</div>
                            )}
                          </div>
                        )}
                        
                        {message.emotion_patterns && (
                          <div style={{ marginTop: '8px', fontSize: '0.8em', opacity: 0.7 }}>
                            <div>🎯 Dominant: {message.emotion_patterns.dominant_emotion}</div>
                            <div>📈 Trend: {message.emotion_patterns.recent_trend}</div>
                          </div>
                        )}
                      </EmotionInfo>
                    )}
                  </MessageBubble>
                </Message>
              ))}
            </MessagesContainer>

            <InputPanel>
              <InputContainer>
                <TextInput
                  value={userText}
                  onChange={(e) => setUserText(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message..."
                  disabled={loading}
                />
                <ActionButton onClick={sendMessage} disabled={loading}>
                  <Send size={20} />
                </ActionButton>
              </InputContainer>
            </InputPanel>
          </MessagesPanel>
            </div>
          </div>

          <WebcamPanel>
            <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>
              <Camera size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Camera Feed
            </h3>
            <WebcamContainer>
              {cameraError ? (
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  height: '240px',
                  backgroundColor: '#f8f9fa',
                  color: '#666',
                  textAlign: 'center',
                  padding: '20px'
                }}>
                  <div>
                    <Camera size={48} style={{ opacity: 0.3, marginBottom: '10px' }} />
                    <div>Camera not available</div>
                  </div>
                </div>
              ) : (
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  width="100%"
                  height={240}
                  videoConstraints={{ 
                    facingMode: 'user',
                    width: { ideal: 320, min: 240 },
                    height: { ideal: 240, min: 180 },
                    frameRate: { ideal: 15, max: 30 }
                  }}
                  onUserMedia={handleCameraReady}
                  onUserMediaError={handleCameraError}
                  style={{ 
                    width: '100%', 
                    height: '240px', 
                    objectFit: 'cover',
                    borderRadius: '15px'
                  }}
                  mirrored={true}
                />
              )}
            </WebcamContainer>
            <p style={{ margin: 0, fontSize: '0.9em', color: '#666', textAlign: 'center' }}>
              {cameraReady ? 
                'Camera ready for emotion detection' : 
                cameraError ? 'Camera not available. Use "Upload" button below.' : 'Initializing camera...'
              }
            </p>
          </WebcamPanel>
        </ChatArea>
      </MainContent>
    </Container>
  );
};

export default ChatInterface;