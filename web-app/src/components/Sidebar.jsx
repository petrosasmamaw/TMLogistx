import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { KeyRound, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { logout } from '../store/slices/authSlice.js';
import { usePortalNav } from '../context/PortalNavContext.jsx';
import { useSidebar } from '../context/SidebarContext.jsx';
import { getPortalNavItems } from '../constants/portalNav.js';
import { roleLabel } from '../constants/roles.js';
import BrandMark from './BrandMark.jsx';
import AccountSheet from './account/AccountSheet.jsx';

function userInitials(user) {
  const name = String(user?.full_name || user?.email || 'U').trim();
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function Sidebar() {
  const dispatch = useDispatch();
  const [accountOpen, setAccountOpen] = useState(false);
  const { user, role } = useSelector((state) => state.auth);
  const { section, setSection } = usePortalNav();
  const { collapsed, toggleCollapsed } = useSidebar();
  const navItems = getPortalNavItems(role);
  const accountRole = roleLabel(role || user?.role);

  return (
    <aside
      className={`portal-sidebar hidden lg:flex shrink-0 flex-col h-full max-h-[100dvh] bg-white border-r border-line overflow-hidden transition-[width,padding] duration-200 ease-out ${
        collapsed ? 'w-[72px] px-2 py-4' : 'w-[248px] px-3.5 py-5'
      }`}
    >
      <div className={`shrink-0 flex items-center gap-2 ${collapsed ? 'flex-col' : 'justify-between'}`}>
        <div className={`flex items-center min-w-0 ${collapsed ? 'justify-center' : 'gap-3 px-1'}`}>
          <BrandMark size="sm" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-base font-extrabold text-ink tracking-[-0.3px] leading-tight truncate">TMLogistx</p>
              <p className="text-xs text-mute font-medium truncate">Fleet & Movement</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={toggleCollapsed}
          className={`flex items-center justify-center rounded-[10px] text-mute hover:text-ink hover:bg-page transition-colors min-h-[40px] min-w-[40px] ${
            collapsed ? 'mt-2' : ''
          }`}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-5 h-5" strokeWidth={1.8} /> : <PanelLeftClose className="w-5 h-5" strokeWidth={1.8} />}
        </button>
      </div>

      <nav className="portal-sidebar-nav flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col gap-0.5 mt-4 pb-2">
        {!collapsed && (
          <p className="px-2.5 pb-2 text-[11px] font-bold uppercase tracking-wide text-mute truncate">{accountRole || 'Workspace'}</p>
        )}
        {collapsed && (
          <p className="sr-only">{accountRole || 'Workspace'}</p>
        )}
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              title={collapsed ? label : undefined}
              className={`relative w-full flex items-center min-h-[44px] rounded-[10px] text-sm font-semibold transition-colors duration-150 ${
                collapsed ? 'justify-center px-0' : 'gap-3 px-2.5'
              } ${
                active
                  ? 'bg-brand-50 text-brand-600 sidebar-nav-active-bar'
                  : 'text-mute hover:bg-page hover:text-ink'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={1.8} />
              {!collapsed && <span className="truncate text-left">{label}</span>}
            </button>
          );
        })}
      </nav>

      <div className={`shrink-0 border-t border-line space-y-2 ${collapsed ? 'pt-3 px-0' : 'pt-3.5 mt-1 px-1'}`}>
        {collapsed ? (
          <div className="flex flex-col items-center gap-1">
            <div
              className="w-10 h-10 rounded-full bg-brand-50 text-brand-700 font-bold text-sm flex items-center justify-center"
              title={user?.full_name || user?.email}
            >
              {userInitials(user)}
            </div>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="w-full flex items-center justify-center min-h-[44px] rounded-[10px] text-mute hover:bg-page hover:text-brand-600 transition-colors"
              title="Account & password"
            >
              <KeyRound className="w-5 h-5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => dispatch(logout())}
              className="w-full flex items-center justify-center min-h-[44px] rounded-[10px] text-mute hover:bg-page hover:text-rose-600 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-5 h-5" strokeWidth={1.8} />
            </button>
          </div>
        ) : (
          <>
            <div className="min-w-0 px-1">
              <p className="text-sm font-bold text-ink truncate">{user?.full_name || 'User'}</p>
              <p className="text-xs text-mute truncate">{user?.email}</p>
              {accountRole && <p className="text-xs text-mute truncate mt-0.5">{accountRole}</p>}
            </div>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="w-full text-left text-[13px] font-bold text-brand-600 hover:text-brand-700 min-h-[44px] flex items-center gap-2 px-1"
            >
              <KeyRound className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              Account & password
            </button>
            <button
              type="button"
              onClick={() => dispatch(logout())}
              className="w-full text-left text-[13px] font-bold text-brand-600 hover:text-brand-700 min-h-[44px] flex items-center gap-2 px-1"
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              Sign out
            </button>
          </>
        )}
      </div>
      <AccountSheet open={accountOpen} onClose={() => setAccountOpen(false)} user={user} />
    </aside>
  );
}