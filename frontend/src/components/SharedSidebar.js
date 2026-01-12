import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import styled from 'styled-components';
import { 
  MessageCircle, 
  BarChart3, 
  Settings, 
  LogOut,
  User
} from 'lucide-react';

const SidebarContainer = styled.div`
  width: 250px;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  flex-direction: column;
  position: fixed;
  left: 0;
  top: 0;
  height: 100vh;
  z-index: 1000;
`;

const SidebarHeader = styled.div`
  padding: 20px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
`;

const Logo = styled.div`
  font-size: 1.2rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 15px;
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  background: rgba(255,255,255,0.1);
  border-radius: 8px;
`;

const UserDetails = styled.div`
  flex: 1;
`;

const Username = styled.div`
  font-weight: 600;
  font-size: 0.9rem;
`;

const UserRole = styled.div`
  font-size: 0.75rem;
  opacity: 0.7;
`;

const NavMenu = styled.div`
  flex: 1;
  padding: 20px 0;
`;

const NavItem = styled.div`
  padding: 12px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.active ? 'rgba(255,255,255,0.1)' : 'transparent'};
  border-right: ${props => props.active ? '3px solid white' : '3px solid transparent'};
  
  &:hover {
    background: rgba(255,255,255,0.1);
  }
`;

const NavText = styled.span`
  font-weight: 500;
`;

const NavSubtext = styled.div`
  font-size: 0.8rem;
  opacity: 0.7;
  margin-top: 2px;
`;

const SidebarFooter = styled.div`
  padding: 20px;
  border-top: 1px solid rgba(255,255,255,0.1);
`;

const SharedSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    {
      id: 'dashboard',
      path: '/',
      icon: BarChart3,
      label: 'Dashboard',
      sublabel: 'Overview & Analytics'
    },
    {
      id: 'chat',
      path: '/chat',
      icon: MessageCircle,
      label: 'Chat',
      sublabel: 'Emotion Recognition'
    },
    {
      id: 'settings',
      path: '/settings',
      icon: Settings,
      label: 'Settings',
      sublabel: 'Preferences'
    }
  ];

  const handleNavClick = (item) => {
    navigate(item.path);
  };

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <SidebarContainer>
      <SidebarHeader>
        <Logo>
          <MessageCircle size={24} />
          EmotiChat
        </Logo>
        
        <UserInfo>
          <User size={20} />
          <UserDetails>
            <Username>{user?.username}</Username>
            <UserRole>Active User</UserRole>
          </UserDetails>
        </UserInfo>
      </SidebarHeader>
      
      <NavMenu>
        {navItems.map(item => {
          const IconComponent = item.icon;
          return (
            <NavItem
              key={item.id}
              active={isActive(item.path)}
              onClick={() => handleNavClick(item)}
            >
              <IconComponent size={20} />
              <div>
                <NavText>{item.label}</NavText>
                <NavSubtext>{item.sublabel}</NavSubtext>
              </div>
            </NavItem>
          );
        })}
      </NavMenu>
      
      <SidebarFooter>
        <NavItem onClick={logout}>
          <LogOut size={20} />
          <NavText>Logout</NavText>
        </NavItem>
      </SidebarFooter>
    </SidebarContainer>
  );
};

export default SharedSidebar;