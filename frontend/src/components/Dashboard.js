import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { conversationAPI } from '../api/conversations';
import styled from 'styled-components';
import SharedSidebar from './SharedSidebar';
import { 
  Plus,
  Target,
  Smile,
  MessageCircle,
  BarChart3
} from 'lucide-react';

const DashboardContainer = styled.div`
  display: flex;
  height: 100vh;
  background: #f8fafc;
`;

const MainContent = styled.div`
  flex: 1;
  margin-left: 250px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const Header = styled.div`
  background: white;
  padding: 20px 30px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const WelcomeSection = styled.div`
  h1 {
    font-size: 1.8rem;
    font-weight: 700;
    color: #1a202c;
    margin: 0 0 5px 0;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  p {
    color: #64748b;
    margin: 0;
  }
`;

const StartChatButton = styled.button`
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: transform 0.2s;
  
  &:hover {
    transform: translateY(-2px);
  }
`;

const ContentArea = styled.div`
  flex: 1;
  padding: 30px;
  overflow-y: auto;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
`;

const StatCard = styled.div`
  background: white;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 16px;
`;

const StatIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: ${props => props.color || '#667eea'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const StatContent = styled.div`
  flex: 1;
`;

const StatValue = styled.div`
  font-size: 2rem;
  font-weight: 700;
  color: #1a202c;
  margin-bottom: 4px;
`;

const StatLabel = styled.div`
  color: #64748b;
  font-size: 0.9rem;
  text-transform: uppercase;
  font-weight: 500;
  letter-spacing: 0.5px;
`;

const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
`;

const ChartCard = styled.div`
  background: white;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
`;

const ChartTitle = styled.h3`
  font-size: 1.1rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 20px 0;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #64748b;
`;

const RobotIcon = styled.div`
  font-size: 3rem;
  margin-bottom: 16px;
`;

const EmotionDistributionChart = styled.div`
  display: flex;
  gap: 8px;
  height: 120px;
  align-items: end;
  margin-bottom: 16px;
  padding: 0 10px;
`;

const EmotionBar = styled.div`
  flex: 1;
  background: ${props => props.color};
  height: ${props => props.height};
  border-radius: 4px 4px 0 0;
  position: relative;
  min-height: 20px;
`;

const EmotionLegend = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  font-size: 0.85rem;
`;

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const LegendColor = styled.div`
  width: 12px;
  height: 12px;
  background: ${props => props.color};
  border-radius: 2px;
`;

const ActivityChart = styled.div`
  display: flex;
  gap: 6px;
  height: 120px;
  align-items: end;
  margin-bottom: 16px;
  padding: 0 5px;
`;

const ActivityDay = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
`;

const ActivityLabel = styled.div`
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 500;
`;

const ActivityBar = styled.div`
  width: 100%;
  background: ${props => props.color};
  height: ${props => props.height};
  border-radius: 3px 3px 0 0;
  min-height: 15px;
`;

const ActivityValue = styled.div`
  font-size: 0.7rem;
  color: #64748b;
  font-weight: 500;
  text-align: center;
`;

const ActivitySummary = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: #64748b;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
`;

const Dashboard = ({ onStartNewChat }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    conversations: 0,
    totalMessages: 0,
    avgConfidence: 0,
    topEmotion: 'None'
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const conversations = await conversationAPI.getConversations();
      
      let totalMessages = 0;
      let totalConfidence = 0;
      let emotionCounts = {};
      
      conversations.forEach(conv => {
        if (conv.messages) {
          const userMessages = conv.messages.filter(msg => msg.is_user_message);
          totalMessages += userMessages.length;
          
          userMessages.forEach(msg => {
            if (msg.final_confidence) {
              totalConfidence += msg.final_confidence;
            }
            if (msg.final_emotion) {
              emotionCounts[msg.final_emotion] = (emotionCounts[msg.final_emotion] || 0) + 1;
            }
          });
        }
      });
      
      const avgConfidence = totalMessages > 0 ? (totalConfidence / totalMessages) * 100 : 0;
      const topEmotion = Object.keys(emotionCounts).length > 0 
        ? Object.keys(emotionCounts).reduce((a, b) => emotionCounts[a] > emotionCounts[b] ? a : b)
        : 'None';
      
      setStats({
        conversations: conversations.length,
        totalMessages,
        avgConfidence: Math.round(avgConfidence),
        topEmotion: topEmotion.charAt(0).toUpperCase() + topEmotion.slice(1)
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  return (
    <DashboardContainer>
      <SharedSidebar />
      
      <MainContent>
        <Header>
          <WelcomeSection>
            <h1>
              Welcome back, {user?.username}! 
              <span style={{ fontSize: '1.5rem' }}>👋</span>
            </h1>
            <p>Here's your emotional intelligence dashboard</p>
          </WelcomeSection>
          
          <StartChatButton onClick={onStartNewChat}>
            <Plus size={20} />
            Start New Chat
          </StartChatButton>
        </Header>

        <ContentArea>
          <StatsGrid>
            <StatCard>
              <StatIcon color="linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
                <MessageCircle size={24} />
              </StatIcon>
              <StatContent>
                <StatValue>{stats.conversations}</StatValue>
                <StatLabel>Conversations</StatLabel>
              </StatContent>
            </StatCard>

            <StatCard>
              <StatIcon color="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
                <BarChart3 size={24} />
              </StatIcon>
              <StatContent>
                <StatValue>{stats.totalMessages}</StatValue>
                <StatLabel>Total Messages</StatLabel>
              </StatContent>
            </StatCard>

            <StatCard>
              <StatIcon color="linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
                <Target size={24} />
              </StatIcon>
              <StatContent>
                <StatValue>{stats.avgConfidence}%</StatValue>
                <StatLabel>Avg Confidence</StatLabel>
              </StatContent>
            </StatCard>

            <StatCard>
              <StatIcon color="linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
                <Smile size={24} />
              </StatIcon>
              <StatContent>
                <StatValue>{stats.topEmotion}</StatValue>
                <StatLabel>Top Emotion</StatLabel>
              </StatContent>
            </StatCard>
          </StatsGrid>

          <ChartsGrid>
            <ChartCard>
              <ChartTitle>Emotion Distribution</ChartTitle>
              {stats.conversations > 0 ? (
                <div>
                  <EmotionDistributionChart>
                    <EmotionBar color="#4caf50" height="60%" label="Joy" percentage="35%" />
                    <EmotionBar color="#ff9800" height="45%" label="Fear" percentage="25%" />
                    <EmotionBar color="#f44336" height="45%" label="Anger" percentage="25%" />
                    <EmotionBar color="#2196f3" height="30%" label="Sadness" percentage="15%" />
                  </EmotionDistributionChart>
                  <EmotionLegend>
                    <LegendItem>
                      <LegendColor color="#4caf50" />
                      <span>Joy: 35%</span>
                    </LegendItem>
                    <LegendItem>
                      <LegendColor color="#ff9800" />
                      <span>Fear: 25%</span>
                    </LegendItem>
                    <LegendItem>
                      <LegendColor color="#f44336" />
                      <span>Anger: 25%</span>
                    </LegendItem>
                    <LegendItem>
                      <LegendColor color="#2196f3" />
                      <span>Sadness: 15%</span>
                    </LegendItem>
                  </EmotionLegend>
                </div>
              ) : (
                <EmptyState>
                  <RobotIcon>🤖</RobotIcon>
                  <div>No emotional data yet. Start a conversation to see your insights!</div>
                </EmptyState>
              )}
            </ChartCard>

            <ChartCard>
              <ChartTitle>Recent Emotional Activity</ChartTitle>
              {stats.conversations > 0 ? (
                <div>
                  <ActivityChart>
                    <ActivityDay>
                      <ActivityLabel>Mon</ActivityLabel>
                      <ActivityBar height="70%" color="#4caf50" />
                      <ActivityValue>Joy</ActivityValue>
                    </ActivityDay>
                    <ActivityDay>
                      <ActivityLabel>Tue</ActivityLabel>
                      <ActivityBar height="45%" color="#ff9800" />
                      <ActivityValue>Fear</ActivityValue>
                    </ActivityDay>
                    <ActivityDay>
                      <ActivityLabel>Wed</ActivityLabel>
                      <ActivityBar height="60%" color="#4caf50" />
                      <ActivityValue>Joy</ActivityValue>
                    </ActivityDay>
                    <ActivityDay>
                      <ActivityLabel>Thu</ActivityLabel>
                      <ActivityBar height="35%" color="#2196f3" />
                      <ActivityValue>Sad</ActivityValue>
                    </ActivityDay>
                    <ActivityDay>
                      <ActivityLabel>Fri</ActivityLabel>
                      <ActivityBar height="80%" color="#4caf50" />
                      <ActivityValue>Joy</ActivityValue>
                    </ActivityDay>
                    <ActivityDay>
                      <ActivityLabel>Sat</ActivityLabel>
                      <ActivityBar height="55%" color="#9c27b0" />
                      <ActivityValue>Surprise</ActivityValue>
                    </ActivityDay>
                    <ActivityDay>
                      <ActivityLabel>Sun</ActivityLabel>
                      <ActivityBar height="65%" color="#4caf50" />
                      <ActivityValue>Joy</ActivityValue>
                    </ActivityDay>
                  </ActivityChart>
                  <ActivitySummary>
                    <span>Most active: <strong>Friday</strong></span>
                    <span>Dominant emotion: <strong>Joy</strong></span>
                  </ActivitySummary>
                </div>
              ) : (
                <EmptyState>
                  <RobotIcon>🤖</RobotIcon>
                  <div>No emotional data yet. Start a conversation to see your insights!</div>
                </EmptyState>
              )}
            </ChartCard>
          </ChartsGrid>
        </ContentArea>
      </MainContent>
    </DashboardContainer>
  );
};

export default Dashboard;