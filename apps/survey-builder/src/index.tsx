import { NexThemeProvider } from "@nex/theme-system";
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import SurveyAppBootstrap from './SurveyAppBootstrap';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
        <NexThemeProvider>
            <BrowserRouter basename={basename}>
                <SurveyAppBootstrap>
                    <App />
                </SurveyAppBootstrap>
            </BrowserRouter>
        </NexThemeProvider>
    </React.StrictMode>
);
