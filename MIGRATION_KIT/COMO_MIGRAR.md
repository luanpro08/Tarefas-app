# Guia Completo de Migração (Instalando Electron do Zero)

Como seu novo starter **ainda não tem Electron**, vamos configurá-lo passo a passo. Siga esta ordem:

## 1. Instalar as Dependências
Abra o terminal na pasta do **novo projeto** e rode estes dois comandos:

### Para o visual do App:
```bash
npm install framer-motion lucide-react
```

### Para o Electron (Sistema):
```bash
npm install --save-dev electron electron-builder concurrently cross-env wait-on
```

## 2. Configurar o `package.json`
Abra o arquivo `package.json` do **novo projeto** e faça estas 3 alterações:

1.  **Adicione a entrada "main":**
    Logo abaixo de `"version"`, adicione:
    ```json
    "main": "electron/main.js",
    ```

2.  **Adicione os Scripts:**
    Na seção `"scripts"`, adicione estas linhas:
    ```json
    "electron:dev": "concurrently \"cross-env BROWSER=none npm run dev\" \"wait-on http://localhost:3000 && electron .\"",
    "electron:build": "npm run build && electron-builder"
    ```

3.  **Adicione a Configuração de Build:**
    No final do arquivo (antes da última `}`), adicione:
    ```json
    ,
    "build": {
      "appId": "com.tarefas.app",
      "productName": "Tarefas",
      "directories": { "output": "dist-electron" },
      "files": [ "dist/**/*", "electron/**/*", "package.json" ],
      "win": {
        "target": [ "nsis" ],
        "icon": "electron/icon.png"
      }
    }
    ```

## 3. Copiar os Arquivos
Agora copie os arquivos da pasta `MIGRATION_KIT` (deste projeto antigo) para o novo:

1.  Crie uma pasta chamada `electron` na raiz do novo projeto.
2.  Copie **`electron/main.js`**, **`electron/preload.js`** e **`electron/icon.png`** para dentro dela.
3.  Copie **`App.tsx`** para a pasta `src` (substituindo o original).

## 4. Testar
Agora é só rodar no novo projeto:
```bash
npm run electron:dev
```
