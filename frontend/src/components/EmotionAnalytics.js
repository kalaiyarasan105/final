import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { BarChart3, TrendingUp, Brain } from 'lucide-react';

const AnalyticsPanel = styled.div`
  background: white;
  border-radius: 15px;
  padding: 20px;
  margin: 20px 0;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
`;

const MetricCard = styled.div`
  background: linear-gradient(135deg, ${props => props.color || '#667eea'} 0%, ${props => props.colorEnd || '#764ba2'} 100%);
  color: white;
  padding: 15px;
  border-radius: 12px;
  margin: 10px 0;
`;

const EmotionChart = styled.div`
  display: flex;
  gap: 10px;
  margin: 15px 0;
  height: 100px;
  align-items: end;
`;

const EmotionBar = styled.div`
  flex: 1;
  background: ${props => props.color};
  height: ${props => props.height}%;
  border-radius: 4px 4px 0 0;
  display: flex;
  align-items: end;
  justify-content: center;
  color: white;
  font-size: 0.8em;
  font-weight: 600;
  padding: 5px 2px;
`;

const InsightCard = styled.div`
  background: #f8f9fa;
  border-left: 4px solid ${props => props.color || '#667eea'};
  padding: 15px;
  margin: 10px 0;
  border-radius: 0 8px 8px 0;
`;

const EmotionAnalytics = ({ messages }) => {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    if (messages && messages.length > 0) {
      analyzeEmotions();
    }
  }, [messages]);

  const analyzeEmotions = () => {
    const userMessages = messages.filter(msg => msg.is_user_message && msg.final_emotion);
    
    if (userMessages.length === 0) return;

    // Emotion distribution
    const emotionCounts = {};
    const emotionColors = {
      joy: '#4caf50',
      sadness: '#2196f3', 
      anger: '#f44336',
      fear: '#ff9800',
      surprise: '#9c27b0',
      disgust: '#795548',
      neutral: '#607d8b'
    };

    userMessages.forEach(msg => {
      emotionCounts[msg.final_emotion] = (emotionCounts[msg.final_emotion] || 0) + 1;
    });

    // Calculate percentages
    const total = userMessages.length;
    const emotionPercentages = {};
    Object.keys(emotionCounts).forEach(emotion => {
      emotionPercentages[emotion] = (emotionCounts[emotion] / total) * 100;
    });

    // Recent trend analysis
    const recentMessages = userMessages.slice(-5);
    const recentEmotions = recentMessages.map(msg => msg.final_emotion);
    const positiveEmotions = ['joy', 'surprise'];
    const negativeEmotions = ['sadness', 'anger', 'fear', 'disgust'];
    
    const recentPositive = recentEmotions.filter(e => positiveEmotions.includes(e)).length;
    const recentNegative = recentEmotions.filter(e => negativeEmotions.includes(e)).length;
    
    let trend = 'stable';
    if (recentPositive > recentNegative) trend = 'improving';
    else if (recentNegative > recentPositive) trend = 'concerning';

    // Dominant emotion
    const dominantEmotion = Object.keys(emotionCounts).reduce((a, b) => 
      emotionCounts[a] > emotionCounts[b] ? a : b
    );

    // Average confidence
    const avgConfidence = userMessages.reduce((sum, msg) => 
      sum + (msg.final_confidence || 0), 0) / userMessages.length;

    setAnalytics({
      emotionPercentages,
      emotionColors,
      dominantEmotion,
      trend,
      avgConfidence,
      totalMessages: total,
      recentEmotions: recentEmotions.slice(-3)
    });
  };

  if (!analytics) {
    return (
      <AnalyticsPanel>
        <h3 style={{ margin: '0 0 15px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Brain size={20} />
          Emotion Analytics
        </h3>
        <p style={{ color: '#666', textAlign: 'center', padding: '20px' }}>
          Send some messages to see your emotion analytics!
        </p>
      </AnalyticsPanel>
    );
  }

  return (
    <AnalyticsPanel>
      <h3 style={{ margin: '0 0 15px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Brain size={20} />
        Emotion Analytics
      </h3>

      {/* Key Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
        <MetricCard color="#667eea" colorEnd="#764ba2">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BarChart3 size={24} />
            <div>
              <div style={{ fontSize: '0.9em', opacity: 0.9 }}>Dominant Emotion</div>
              <div style={{ fontSize: '1.2em', fontWeight: '600', textTransform: 'capitalize' }}>
                {analytics.dominantEmotion}
              </div>
            </div>
          </div>
        </MetricCard>

        <MetricCard color={
          analytics.trend === 'improving' ? '#4caf50' :
          analytics.trend === 'concerning' ? '#f44336' : '#ff9800'
        }>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <TrendingUp size={24} />
            <div>
              <div style={{ fontSize: '0.9em', opacity: 0.9 }}>Recent Trend</div>
              <div style={{ fontSize: '1.2em', fontWeight: '600', textTransform: 'capitalize' }}>
                {analytics.trend}
              </div>
            </div>
          </div>
        </MetricCard>
      </div>

      {/* Emotion Distribution Chart */}
      <div style={{ marginBottom: '20px' }}>
        <h4 style={{ margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart3 size={16} />
          Emotion Distribution
        </h4>
        <EmotionChart>
          {Object.entries(analytics.emotionPercentages).map(([emotion, percentage]) => (
            <EmotionBar
              key={emotion}
              height={Math.max(percentage, 5)} // Minimum 5% for visibility
              color={analytics.emotionColors[emotion]}
              title={`${emotion}: ${percentage.toFixed(1)}%`}
            >
              {percentage > 15 ? emotion.slice(0,3) : ''}
            </EmotionBar>
          ))}
        </EmotionChart>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.8em' }}>
          {Object.entries(analytics.emotionPercentages).map(([emotion, percentage]) => (
            <div key={emotion} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div 
                style={{ 
                  width: '12px', 
                  height: '12px', 
                  backgroundColor: analytics.emotionColors[emotion],
                  borderRadius: '2px'
                }}
              />
              <span style={{ textTransform: 'capitalize' }}>
                {emotion}: {percentage.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      <div>
        <h4 style={{ margin: '0 0 10px 0' }}>Insights</h4>
        
        <InsightCard color="#4caf50">
          <strong>Detection Accuracy:</strong> {(analytics.avgConfidence * 100).toFixed(1)}% average confidence
        </InsightCard>

        <InsightCard color="#2196f3">
          <strong>Session Summary:</strong> Analyzed {analytics.totalMessages} messages with {Object.keys(analytics.emotionPercentages).length} different emotions detected
        </InsightCard>

        {analytics.recentEmotions.length > 0 && (
          <InsightCard color="#ff9800">
            <strong>Recent Pattern:</strong> Your last emotions were: {analytics.recentEmotions.map(e => e).join(' → ')}
          </InsightCard>
        )}

        {analytics.trend === 'concerning' && (
          <InsightCard color="#f44336">
            <strong>Wellness Check:</strong> I notice you've been experiencing some challenging emotions. Remember, it's okay to feel this way, and talking about it can help.
          </InsightCard>
        )}

        {analytics.trend === 'improving' && (
          <InsightCard color="#4caf50">
            <strong>Positive Trend:</strong> Great to see your mood improving! Keep up the positive momentum.
          </InsightCard>
        )}
      </div>
    </AnalyticsPanel>
  );
};

export default EmotionAnalytics;