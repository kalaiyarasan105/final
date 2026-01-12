import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import styled from 'styled-components';
import SharedSidebar from './SharedSidebar';
import { 
  User, 
  Settings as SettingsIcon, 
  Shield, 
  Info,
  Save
} from 'lucide-react';

const SettingsContainer = styled.div`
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
  padding: 30px;
  border-bottom: 1px solid #e2e8f0;
`;

const HeaderTitle = styled.h1`
  font-size: 2rem;
  font-weight: 700;
  color: #1a202c;
  margin: 0 0 8px 0;
`;

const HeaderSubtitle = styled.p`
  color: #64748b;
  margin: 0;
  font-size: 1rem;
`;

const ContentArea = styled.div`
  flex: 1;
  display: flex;
  overflow: hidden;
`;

const SettingsSidebar = styled.div`
  width: 250px;
  background: #f1f5f9;
  border-right: 1px solid #e2e8f0;
  padding: 20px 0;
`;

const SettingsNav = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const NavItem = styled.div`
  padding: 12px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.active ? '#667eea' : 'transparent'};
  color: ${props => props.active ? 'white' : '#64748b'};
  border-radius: ${props => props.active ? '0 25px 25px 0' : '0'};
  margin-right: ${props => props.active ? '0' : '0'};
  
  &:hover {
    background: ${props => props.active ? '#667eea' : '#e2e8f0'};
    color: ${props => props.active ? 'white' : '#1a202c'};
  }
`;

const NavText = styled.span`
  font-weight: 500;
`;

const SettingsContent = styled.div`
  flex: 1;
  padding: 30px;
  overflow-y: auto;
  background: white;
`;

const Section = styled.div`
  margin-bottom: 40px;
`;

const SectionTitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 20px 0;
`;

const FormGroup = styled.div`
  margin-bottom: 20px;
`;

const Label = styled.label`
  display: block;
  font-weight: 500;
  color: #374151;
  margin-bottom: 8px;
`;

const Input = styled.input`
  width: 100%;
  max-width: 400px;
  padding: 12px 16px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.2s;
  
  &:focus {
    outline: none;
    border-color: #667eea;
  }
  
  &:disabled {
    background-color: #f9fafb;
    color: #6b7280;
  }
`;

const Button = styled.button`
  background: #667eea;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: background-color 0.2s;
  
  &:hover {
    background: #5a6fd8;
  }
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const InfoCard = styled.div`
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
  margin-top: 20px;
`;

const InfoTitle = styled.h3`
  font-size: 1.1rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 8px 0;
`;

const InfoText = styled.p`
  color: #64748b;
  margin: 0;
  line-height: 1.5;
`;

const DataManagementCard = styled.div`
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
`;

const DataManagementTitle = styled.h3`
  font-size: 1.2rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 20px 0;
`;

const DataItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid #e2e8f0;
  
  &:last-child {
    border-bottom: none;
  }
`;

const DataItemContent = styled.div`
  flex: 1;
`;

const DataItemTitle = styled.h4`
  font-size: 1rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 4px 0;
`;

const DataItemDescription = styled.p`
  color: #64748b;
  margin: 0;
  font-size: 0.9rem;
`;

const ExportButton = styled.button`
  background: #667eea;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  
  &:hover {
    background: #5a6fd8;
  }
`;

const RetentionSelect = styled.select`
  padding: 10px 16px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  background: white;
  cursor: pointer;
  
  &:focus {
    outline: none;
    border-color: #667eea;
  }
`;

const DangerZone = styled.div`
  background: #fef2f2;
  border: 2px solid #fecaca;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
`;

const DangerZoneTitle = styled.h3`
  font-size: 1.2rem;
  font-weight: 600;
  color: #dc2626;
  margin: 0 0 20px 0;
`;

const DangerItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const DangerItemContent = styled.div`
  flex: 1;
`;

const DangerItemTitle = styled.h4`
  font-size: 1rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 4px 0;
`;

const DangerItemDescription = styled.p`
  color: #64748b;
  margin: 0;
  font-size: 0.9rem;
`;

const DeleteButton = styled.button`
  background: #dc2626;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  
  &:hover {
    background: #b91c1c;
  }
`;

const PreferenceSection = styled.div`
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e2e8f0;
  
  &:last-of-type {
    border-bottom: none;
    margin-bottom: 24px;
  }
`;

const PreferenceSectionTitle = styled.h3`
  font-size: 1.1rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 16px 0;
`;

const PreferenceItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
`;

const PreferenceContent = styled.div`
  flex: 1;
`;

const PreferenceTitle = styled.h4`
  font-size: 1rem;
  font-weight: 600;
  color: #1a202c;
  margin: 0 0 4px 0;
`;

const PreferenceDescription = styled.p`
  color: #64748b;
  margin: 0;
  font-size: 0.9rem;
`;

const ToggleSwitch = styled.label`
  position: relative;
  display: inline-block;
  width: 50px;
  height: 24px;
  cursor: pointer;
`;

const ToggleInput = styled.input`
  opacity: 0;
  width: 0;
  height: 0;
  
  &:checked + span {
    background-color: #667eea;
  }
  
  &:checked + span:before {
    transform: translateX(26px);
  }
`;

const ToggleSlider = styled.span`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: ${props => props.active ? '#667eea' : '#cbd5e1'};
  transition: 0.3s;
  border-radius: 24px;
  
  &:before {
    position: absolute;
    content: "";
    height: 18px;
    width: 18px;
    left: ${props => props.active ? '29px' : '3px'};
    bottom: 3px;
    background-color: white;
    transition: 0.3s;
    border-radius: 50%;
  }
`;

const SavePreferencesButton = styled.button`
  background: #667eea;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 24px;
  
  &:hover {
    background: #5a6fd8;
  }
`;

const Settings = () => {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState('profile');
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  // Preferences state
  const [preferences, setPreferences] = useState({
    darkMode: false,
    webcam: true
  });

  // Load saved preferences on component mount
  useEffect(() => {
    const savedPreferences = localStorage.getItem('emotichat-preferences');
    if (savedPreferences) {
      const parsed = JSON.parse(savedPreferences);
      setPreferences(parsed);
      
      // Apply dark mode if it was previously enabled
      if (parsed.darkMode) {
        document.body.classList.add('dark-mode');
      }
    }
  }, []);

  const settingsNavItems = [
    {
      id: 'profile',
      icon: User,
      label: 'Profile'
    },
    {
      id: 'preferences',
      icon: SettingsIcon,
      label: 'Preferences'
    },
    {
      id: 'privacy',
      icon: Shield,
      label: 'Privacy'
    },
    {
      id: 'about',
      icon: Info,
      label: 'About'
    }
  ];

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handlePreferenceToggle = (preference) => {
    setPreferences(prev => ({
      ...prev,
      [preference]: !prev[preference]
    }));
    
    // Apply dark mode immediately when toggled
    if (preference === 'darkMode') {
      document.body.classList.toggle('dark-mode', !preferences.darkMode);
    }
  };

  const handleSaveProfile = () => {
    // TODO: Implement profile update API call
    console.log('Saving profile:', formData);
  };

  const handleChangePassword = () => {
    // TODO: Implement password change API call
    console.log('Changing password');
  };

  const handleSavePreferences = () => {
    // Save preferences to localStorage
    localStorage.setItem('emotichat-preferences', JSON.stringify(preferences));
    
    // Apply dark mode to body
    document.body.classList.toggle('dark-mode', preferences.darkMode);
    
    console.log('Preferences saved:', preferences);
    
    // Show success message (you can replace with toast notification)
    alert('Preferences saved successfully!');
  };

  const handleExportData = () => {
    // TODO: Implement data export functionality
    console.log('Exporting user data...');
    alert('Data export feature will be implemented soon!');
  };

  const handleDeleteAccount = () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete your account? This action cannot be undone.'
    );
    
    if (confirmed) {
      // TODO: Implement account deletion API call
      console.log('Deleting account...');
      alert('Account deletion feature will be implemented soon!');
    }
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'profile':
        return (
          <div>
            <Section>
              <SectionTitle>Profile Settings</SectionTitle>
              
              <FormGroup>
                <Label>Username</Label>
                <Input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="Enter your username"
                />
              </FormGroup>
              
              <FormGroup>
                <Label>Email</Label>
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter your email"
                />
              </FormGroup>
              
              <Button onClick={handleSaveProfile}>
                <Save size={18} />
                Save Changes
              </Button>
            </Section>

            <Section>
              <SectionTitle>Change Password</SectionTitle>
              
              <FormGroup>
                <Label>Current Password</Label>
                <Input
                  type="password"
                  name="currentPassword"
                  value={formData.currentPassword}
                  onChange={handleInputChange}
                  placeholder="Enter current password"
                />
              </FormGroup>
              
              <FormGroup>
                <Label>New Password</Label>
                <Input
                  type="password"
                  name="newPassword"
                  value={formData.newPassword}
                  onChange={handleInputChange}
                  placeholder="Enter new password"
                />
              </FormGroup>
              
              <FormGroup>
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Confirm new password"
                />
              </FormGroup>
              
              <Button onClick={handleChangePassword}>
                <Save size={18} />
                Change Password
              </Button>
            </Section>
          </div>
        );
      
      case 'preferences':
        return (
          <div>
            <Section>
              <SectionTitle>App Preferences</SectionTitle>
              
              <PreferenceSection>
                <PreferenceSectionTitle>Appearance</PreferenceSectionTitle>
                
                <PreferenceItem>
                  <PreferenceContent>
                    <PreferenceTitle>Dark Mode</PreferenceTitle>
                    <PreferenceDescription>Switch between light and dark themes</PreferenceDescription>
                  </PreferenceContent>
                  <ToggleSwitch active={preferences.darkMode}>
                    <ToggleInput 
                      type="checkbox" 
                      checked={preferences.darkMode}
                      onChange={() => handlePreferenceToggle('darkMode')}
                    />
                    <ToggleSlider active={preferences.darkMode} />
                  </ToggleSwitch>
                </PreferenceItem>
              </PreferenceSection>
              
              <PreferenceSection>
                <PreferenceSectionTitle>Camera & Detection</PreferenceSectionTitle>
                
                <PreferenceItem>
                  <PreferenceContent>
                    <PreferenceTitle>Enable Webcam</PreferenceTitle>
                    <PreferenceDescription>Allow facial emotion detection via camera</PreferenceDescription>
                  </PreferenceContent>
                  <ToggleSwitch active={preferences.webcam}>
                    <ToggleInput 
                      type="checkbox" 
                      checked={preferences.webcam}
                      onChange={() => handlePreferenceToggle('webcam')}
                    />
                    <ToggleSlider active={preferences.webcam} />
                  </ToggleSwitch>
                </PreferenceItem>
              </PreferenceSection>
              
              <SavePreferencesButton onClick={handleSavePreferences}>
                <Save size={18} />
                Save Preferences
              </SavePreferencesButton>
            </Section>
          </div>
        );
      
      case 'privacy':
        return (
          <div>
            <Section>
              <SectionTitle>Privacy & Data</SectionTitle>
              
              <DataManagementCard>
                <DataManagementTitle>Data Management</DataManagementTitle>
                
                <DataItem>
                  <DataItemContent>
                    <DataItemTitle>Export Your Data</DataItemTitle>
                    <DataItemDescription>
                      Download a copy of all your data including conversations, analytics, and preferences
                    </DataItemDescription>
                  </DataItemContent>
                  <ExportButton onClick={handleExportData}>
                    📥 Export Data
                  </ExportButton>
                </DataItem>
                
                <DataItem>
                  <DataItemContent>
                    <DataItemTitle>Data Retention</DataItemTitle>
                    <DataItemDescription>
                      How long to keep your conversation data
                    </DataItemDescription>
                  </DataItemContent>
                  <RetentionSelect>
                    <option value="30">30 days</option>
                    <option value="90" selected>90 days</option>
                    <option value="180">180 days</option>
                    <option value="365">1 year</option>
                    <option value="forever">Forever</option>
                  </RetentionSelect>
                </DataItem>
              </DataManagementCard>
              
              <DangerZone>
                <DangerZoneTitle>Danger Zone</DangerZoneTitle>
                
                <DangerItem>
                  <DangerItemContent>
                    <DangerItemTitle>Delete Account</DangerItemTitle>
                    <DangerItemDescription>
                      Permanently delete your account and all associated data. This action cannot be undone.
                    </DangerItemDescription>
                  </DangerItemContent>
                  <DeleteButton onClick={handleDeleteAccount}>
                    🗑️ Delete Account
                  </DeleteButton>
                </DangerItem>
              </DangerZone>
              
              <InfoCard>
                <InfoTitle>Data Privacy</InfoTitle>
                <InfoText>
                  Your conversations and emotion data are stored locally and are not shared with third parties. 
                  All emotion analysis is performed on your device or our secure servers.
                </InfoText>
              </InfoCard>
            </Section>
          </div>
        );
      
      case 'about':
        return (
          <div>
            <Section>
              <SectionTitle>About EmotiChat</SectionTitle>
              <InfoCard>
                <InfoTitle>Version 1.0.0</InfoTitle>
                <InfoText>
                  EmotiChat is an advanced emotion recognition chatbot that analyzes both text and facial expressions 
                  to provide intelligent, empathetic responses. Built with React, FastAPI, and state-of-the-art 
                  machine learning models.
                </InfoText>
              </InfoCard>
              
              <InfoCard>
                <InfoTitle>Technology Stack</InfoTitle>
                <InfoText>
                  • Frontend: React, Styled Components<br/>
                  • Backend: FastAPI, Python<br/>
                  • ML Models: DistilBERT, Vision Transformer<br/>
                  • Real-time: WebRTC Camera Integration
                </InfoText>
              </InfoCard>
            </Section>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <SettingsContainer>
      <SharedSidebar />
      
      <MainContent>
        <Header>
          <HeaderTitle>Settings</HeaderTitle>
          <HeaderSubtitle>Manage your account, preferences, and privacy settings</HeaderSubtitle>
        </Header>
        
        <ContentArea>
          <SettingsSidebar>
            <SettingsNav>
              {settingsNavItems.map(item => {
                const IconComponent = item.icon;
                return (
                  <NavItem
                    key={item.id}
                    active={activeSection === item.id}
                    onClick={() => setActiveSection(item.id)}
                  >
                    <IconComponent size={20} />
                    <NavText>{item.label}</NavText>
                  </NavItem>
                );
              })}
            </SettingsNav>
          </SettingsSidebar>
          
          <SettingsContent>
            {renderContent()}
          </SettingsContent>
        </ContentArea>
      </MainContent>
    </SettingsContainer>
  );
};

export default Settings;