import { useEffect, useState } from 'react';

export type Appearance = 'light' | 'dark' | 'system';

const applyTheme = () => {
    document.documentElement.classList.add('dark');
};

export function initializeTheme() {
    localStorage.setItem('appearance', 'dark');
    applyTheme();
}

export function useAppearance() {
    const [appearance, setAppearance] = useState<Appearance>('dark');

    const updateAppearance = () => {
        setAppearance('dark');
        localStorage.setItem('appearance', 'dark');
        applyTheme();
    };

    useEffect(() => {
        updateAppearance();
    }, []);

    return { appearance, updateAppearance };
}