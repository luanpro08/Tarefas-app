/**
 * ============================================
 * ELECTRON MAIN PROCESS
 * ============================================
 * 
 * Processo principal do Electron que gerencia:
 * - Criação e controle da janela
 * - Always on top
 * - Opacidade ajustável
 * - Notificações do sistema
 * - Armazenamento local
 */

const { app, BrowserWindow, ipcMain, Notification, Menu, Tray } = require('electron');
const path = require('path');
console.log('🚀 ELECTRON MAIN PROCESS STARTED');
const isDev = !app.isPackaged;

// Desabilita aceleração de hardware para evitar erros de cache GPU
app.disableHardwareAcceleration();

let mainWindow;
let tray;

// Configurações padrão
const defaultSettings = {
    alwaysOnTop: true,
    opacity: 0.95,
    darkMode: false,
    width: 450,
    height: 650,
    x: undefined,
    y: undefined
};

/**
 * Cria a janela principal do aplicativo
 */
function createWindow() {
    console.log('📦 Creating window...');
    try {
        // Carrega configurações salvas
        const settings = { ...defaultSettings };

        mainWindow = new BrowserWindow({
            width: settings.width,
            height: settings.height,
            x: settings.x,
            y: settings.y,
            minWidth: 350,
            minHeight: 500,
            resizable: true,  // Permite redimensionar a janela
            frame: false,  // Remove a barra de título
            transparent: false, // Transparência desativada para permitir redimensionamento
            backgroundColor: '#242424', // Cor de fundo padrão
            alwaysOnTop: settings.alwaysOnTop,
            opacity: settings.opacity,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                preload: path.join(__dirname, 'preload.cjs')
            },
            icon: path.join(__dirname, 'icon.png')
        });

        // Remove o menu (File, Edit, View, etc.)
        Menu.setApplicationMenu(null);

        // Carrega a aplicação
        const startURL = isDev
            ? 'http://localhost:5173'
            : `file://${path.join(__dirname, '../dist/index.html')}`;

        mainWindow.loadURL(startURL);

        // DevTools desativado (descomentar para debug)
        // if (isDev) {
        //     mainWindow.webContents.openDevTools({ mode: 'detached' });
        // }

        // Salva posição e tamanho ao fechar
        mainWindow.on('close', () => {
            const bounds = mainWindow.getBounds();
            // Aqui você pode salvar em um arquivo de configuração
            console.log('Salvando configurações:', bounds);
        });

        mainWindow.on('closed', () => {
            mainWindow = null;
        });

        // Cria o menu da bandeja do sistema
        try {
            createTray();
            console.log('✅ Window created successfully');
        } catch (error) {
            console.error('❌ Tray creation failed:', error);
        }
    } catch (error) {
        console.error('❌ Window creation failed:', error);
        throw error;
    }
}

/**
 * Cria ícone na bandeja do sistema
 */
function createTray() {
    // Você precisará adicionar um ícone em electron/icon.png
    const iconPath = path.join(__dirname, 'icon.png');

    tray = new Tray(iconPath);

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Mostrar',
            click: () => {
                mainWindow.show();
            }
        },
        {
            label: 'Always on Top',
            type: 'checkbox',
            checked: true,
            click: (menuItem) => {
                mainWindow.setAlwaysOnTop(menuItem.checked);
            }
        },
        { type: 'separator' },
        {
            label: 'Sair',
            click: () => {
                app.quit();
            }
        }
    ]);

    tray.setToolTip('Tarefas');
    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
        mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
    });
}

/**
 * IPC Handlers - Comunicação com o renderer
 */

// Toggle Always on Top
ipcMain.handle('toggle-always-on-top', (event, value) => {
    mainWindow.setAlwaysOnTop(value);
    return value;
});

// Ajustar opacidade
ipcMain.handle('set-opacity', (event, value) => {
    mainWindow.setOpacity(value);
    return value;
});

// Obter opacidade atual
ipcMain.handle('get-opacity', () => {
    return mainWindow.getOpacity();
});

// Mostrar notificação
ipcMain.handle('show-notification', (event, { title, body }) => {
    if (Notification.isSupported()) {
        new Notification({
            title,
            body,
            icon: path.join(__dirname, 'icon.png')
        }).show();
    }
    return true;
});

// Minimizar para bandeja
ipcMain.handle('minimize-to-tray', () => {
    mainWindow.hide();
    return true;
});

// Obter tema do sistema
ipcMain.handle('get-system-theme', () => {
    return require('electron').nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
});

// Fechar janela
ipcMain.handle('close-window', () => {
    mainWindow.close();
    return true;
});

// Minimizar janela
ipcMain.handle('minimize-window', () => {
    mainWindow.minimize();
    return true;
});

/**
 * Eventos do App
 */

app.whenReady().then(() => {
    console.log('⚡ App ready, creating window...');
    createWindow();
}).catch(error => {
    console.error('❌ App ready failed:', error);
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// Previne múltiplas instâncias
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
        }
    });
}
