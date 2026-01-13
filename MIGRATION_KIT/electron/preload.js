/**
 * ============================================
 * ELECTRON PRELOAD SCRIPT
 * ============================================
 * 
 * Script de ponte entre o processo principal (Electron)
 * e o renderer (React). Expõe APIs seguras para o React.
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expõe APIs seguras para o React
contextBridge.exposeInMainWorld('electronAPI', {
    // Always on Top
    toggleAlwaysOnTop: (value) => ipcRenderer.invoke('toggle-always-on-top', value),

    // Opacidade
    setOpacity: (value) => ipcRenderer.invoke('set-opacity', value),
    getOpacity: () => ipcRenderer.invoke('get-opacity'),

    // Notificações
    showNotification: (title, body) => ipcRenderer.invoke('show-notification', { title, body }),

    // Minimizar para bandeja
    minimizeToTray: () => ipcRenderer.invoke('minimize-to-tray'),

    // Tema do sistema
    getSystemTheme: () => ipcRenderer.invoke('get-system-theme'),

    // Controles de janela
    closeWindow: () => ipcRenderer.invoke('close-window'),
    minimizeWindow: () => ipcRenderer.invoke('minimize-window'),

    // Verifica se está rodando no Electron
    isElectron: true
});
