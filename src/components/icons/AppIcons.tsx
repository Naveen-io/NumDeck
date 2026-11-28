import React from 'react';
import {
  Blender,
  Chrome,
  Discord,
  Firefox,
  Github,
  Gmail,
  GoogleCalendar,
  GoogleDrive,
  Instagram,
  MicrosoftEdge,
  MicrosoftExcel,
  MicrosoftTeams,
  MicrosoftWord,
  Notepadplusplus,
  Notion,
  Obs,
  Photoshop,
  Powershell,
  Premiere,
  Reddit,
  Slack,
  Spotify,
  Steam,
  Twitch,
  VisualStudio,
  VisualStudioCode,
  VlcMediaPlayer,
  XFormerlyTwitter,
  Youtube,
} from '@thesvg/react';

export interface AppIconProps {
  className?: string;
  size?: number;
}

export const ChromeIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Chrome width={size} height={size} className={className} aria-hidden="true" />
);

export const EdgeIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <MicrosoftEdge width={size} height={size} className={className} aria-hidden="true" />
);

export const FirefoxIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Firefox width={size} height={size} className={className} aria-hidden="true" />
);

export const DiscordIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Discord width={size} height={size} className={className} aria-hidden="true" />
);

export const SpotifyIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Spotify width={size} height={size} className={className} aria-hidden="true" />
);

export const VSCodeIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <VisualStudioCode width={size} height={size} className={className} aria-hidden="true" />
);

export const VisualStudioIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <VisualStudio width={size} height={size} className={className} aria-hidden="true" />
);

export const SteamIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Steam width={size} height={size} className={className} aria-hidden="true" />
);

export const OBSIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Obs width={size} height={size} className={className} aria-hidden="true" />
);

// Windows 11 File Explorer (clean Fluent multi-color vector; not included in @thesvg/react)
export const ExplorerIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <path
      d="M2 5.5C2 4.12 3.12 3 4.5 3h4.59a2 2 0 0 1 1.41.59L12.41 5.5H19.5A2.5 2.5 0 0 1 22 8v10.5a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 18.5v-13Z"
      fill="#F59E0B"
    />
    <path
      d="M2 8.5h20v10a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 18.5v-10Z"
      fill="#FBBF24"
    />
    <rect x="7" y="13.5" width="10" height="7.5" rx="1" fill="#0078D4" />
    <rect x="9.5" y="15.5" width="5" height="2" rx="0.75" fill="#7DD3FC" />
  </svg>
);

// Windows 11 Notepad (clean Fluent multi-color vector; not included in @thesvg/react)
export const NotepadIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <rect x="4" y="4" width="16" height="17" rx="2.5" fill="#F8FAFC" />
    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5V8H4V6.5Z" fill="#0284C7" />
    <rect x="7" y="2.5" width="1.8" height="3.2" rx="0.9" fill="#38BDF8" />
    <rect x="11.1" y="2.5" width="1.8" height="3.2" rx="0.9" fill="#38BDF8" />
    <rect x="15.2" y="2.5" width="1.8" height="3.2" rx="0.9" fill="#38BDF8" />
    <path
      d="M7.5 11.5h9M7.5 14.5h9M7.5 17.5h6"
      stroke="#64748B"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

// Windows Terminal (clean Fluent multi-color vector)
export const WindowsTerminalIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <rect x="2" y="4" width="20" height="16" rx="2.5" fill="#1E293B" stroke="#475569" strokeWidth="1" />
    <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h15A2.5 2.5 0 0 1 22 6.5V8H2V6.5Z" fill="#334155" />
    <rect x="4" y="5.2" width="4" height="1.6" rx="0.8" fill="#38BDF8" />
    <rect x="9" y="5.2" width="4" height="1.6" rx="0.8" fill="#4ADE80" />
    <path d="m6.5 11.5 3.5 3-3.5 3" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 17.5h4.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const PowerShellIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Powershell width={size} height={size} className={className} aria-hidden="true" />
);

export const NotepadPlusPlusIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Notepadplusplus width={size} height={size} className={className} aria-hidden="true" />
);

export const VLCIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <VlcMediaPlayer width={size} height={size} className={className} aria-hidden="true" />
);

export const PhotoshopIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Photoshop width={size} height={size} className={className} aria-hidden="true" />
);

export const PremiereIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Premiere width={size} height={size} className={className} aria-hidden="true" />
);

export const BlenderIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Blender width={size} height={size} className={className} aria-hidden="true" />
);

export const ExcelIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <MicrosoftExcel width={size} height={size} className={className} aria-hidden="true" />
);

export const WordIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <MicrosoftWord width={size} height={size} className={className} aria-hidden="true" />
);

export const TeamsIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <MicrosoftTeams width={size} height={size} className={className} aria-hidden="true" />
);

export const SlackIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Slack width={size} height={size} className={className} aria-hidden="true" />
);

export const YouTubeIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Youtube width={size} height={size} className={className} aria-hidden="true" />
);

export const TwitchIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Twitch width={size} height={size} className={className} aria-hidden="true" />
);

export const GitHubIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Github variant="dark" width={size} height={size} className={className} aria-hidden="true" />
);

export const NotionIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Notion
    width={size}
    height={size}
    className={className}
    style={{ color: '#111827' }}
    aria-hidden="true"
  />
);

export const GmailIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Gmail width={size} height={size} className={className} aria-hidden="true" />
);

export const GoogleCalendarIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <GoogleCalendar width={size} height={size} className={className} aria-hidden="true" />
);

export const GoogleDriveIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <GoogleDrive width={size} height={size} className={className} aria-hidden="true" />
);

export const InstagramIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Instagram width={size} height={size} className={className} aria-hidden="true" />
);

export const TwitterXIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <XFormerlyTwitter variant="dark" width={size} height={size} className={className} aria-hidden="true" />
);

export const RedditIcon: React.FC<AppIconProps> = ({ className = '', size = 20 }) => (
  <Reddit width={size} height={size} className={className} aria-hidden="true" />
);

// Registry of supported applications for fast lookup
export const KNOWN_APP_ICONS: Record<string, React.FC<AppIconProps>> = {
  chrome: ChromeIcon,
  googlechrome: ChromeIcon,
  edge: EdgeIcon,
  msedge: EdgeIcon,
  firefox: FirefoxIcon,
  discord: DiscordIcon,
  spotify: SpotifyIcon,
  vscode: VSCodeIcon,
  code: VSCodeIcon,
  visualstudio: VisualStudioIcon,
  devenv: VisualStudioIcon,
  steam: SteamIcon,
  obs: OBSIcon,
  obs64: OBSIcon,
  explorer: ExplorerIcon,
  notepad: NotepadIcon,
  notepadplusplus: NotepadPlusPlusIcon,
  terminal: WindowsTerminalIcon,
  wt: WindowsTerminalIcon,
  powershell: PowerShellIcon,
  pwsh: PowerShellIcon,
  vlc: VLCIcon,
  photoshop: PhotoshopIcon,
  premiere: PremiereIcon,
  blender: BlenderIcon,
  excel: ExcelIcon,
  word: WordIcon,
  teams: TeamsIcon,
  msteams: TeamsIcon,
  slack: SlackIcon,
  youtube: YouTubeIcon,
  twitch: TwitchIcon,
  github: GitHubIcon,
  notion: NotionIcon,
  gmail: GmailIcon,
  mail: GmailIcon,
  calendar: GoogleCalendarIcon,
  googlecalendar: GoogleCalendarIcon,
  drive: GoogleDriveIcon,
  googledrive: GoogleDriveIcon,
  instagram: InstagramIcon,
  twitter: TwitterXIcon,
  x: TwitterXIcon,
  reddit: RedditIcon,
};

export const getAppIconComponent = (iconKey: string): React.FC<AppIconProps> | null => {
  const normalized = iconKey.toLowerCase().replace(/[\s\-_.]/g, '');
  return KNOWN_APP_ICONS[normalized] || null;
};
