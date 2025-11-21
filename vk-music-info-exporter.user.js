// ==UserScript==
// @name                R3 VK Music Info Exporter
// @name:ru             R3 Экспорт информации о музыке ВК
// @namespace           https://github.com/joness/vk-music-info-exporter
// @version             0.02.11
// @description         Add the copy button and the export button to copy full song name or export music playlist in Vk
// @description:ru      Добавляет кнопки для копиравания полного названия или экспортирования всего вашего списка музыки ВК
// @author              R3
// @match               https://vk.com/*
// @downloadURL         https://raw.githubusercontent.com/joness/vk-music-info-exporter/master/vk-music-info-exporter.user.js
// @updateURL           https://raw.githubusercontent.com/joness/vk-music-info-exporter/master/vk-music-info-exporter.user.js
// @icon                https://www.google.com/s2/favicons?sz=64&domain=vk.com
// @grant               none
// @license             MIT
// ==/UserScript==

(function () {
    'use strict';

    // --- НАСТРОЙКИ ---
    const isDebug = false; // Включить/выключить логи в консоли
    let showCopyButtons = false; // По умолчанию кнопки копирования у треков скрыты

    // --- ШАБЛОНЫ И НАСТРОЙКИ ---
    const defaultExportTemplate = '{{reverseIndex}}. {{artist}} - {{title}} - [{{duration}}]';
    const defaultCopyTemplate = '{{artist}} - {{title}}';

    let exportTemplate = defaultExportTemplate;
    let copyTemplate = defaultCopyTemplate;

    // Загружаем настройки из localStorage
    const savedExportTemplate = localStorage.getItem('r3_vk_export_template');
    if (savedExportTemplate) exportTemplate = savedExportTemplate;

    const savedCopyTemplate = localStorage.getItem('r3_vk_copy_template');
    if (savedCopyTemplate) copyTemplate = savedCopyTemplate;

    const savedShowCopyButtons = localStorage.getItem('r3_vk_show_copy_buttons');
    if (savedShowCopyButtons) {
        showCopyButtons = savedShowCopyButtons === 'true';
    }


    // --- SVG ИКОНКИ ---
    const svgCopyBtn = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="fill:currentColor;">
<path d="M16 1H4C2.9 1 2 1.9 2 3V17H4V3H16V1ZM20 5H8C6.9 5 6 5.9 6 7V21C6 22.1 6.9 23 8 23H20C21.1 23 22 22.1 22 21V7C22 5.9 21.1 5 20 5ZM20 21H8V7H20V21Z"/>
</svg>`;

    const svgExportBtn = `<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g id="export_24__Page-2" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd"><g id="export_24__export_24"><path d="M0 0h24v24H0z" id="export_24__Shape"></path><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" id="export_24__Mask" fill="currentColor"></path></g></g></svg>`;

    const svgSettingsBtn = `<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.44,0.17-0.48,0.41L9.22,5.72C8.63,5.96,8.1,6.29,7.6,6.67L5.21,5.71C4.99,5.62,4.74,5.69,4.62,5.91L2.7,9.23 c-0.11,0.2-0.06,0.47,0.12,0.61l2.03,1.58C4.82,11.69,4.8,12.01,4.8,12.33c0,0.32,0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.38,2.91 c0.04,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.48-0.41l0.38-2.91c0.59-0.24,1.12-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0.01,0.59-0.22l1.92-3.32c0.11-0.2,0.06-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z" fill="currentColor"></path></svg>`;

    const svgResetBtn = `<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" fill="currentColor"></path></svg>`;


    /**
     * Выводит лог в консоль, только если включен режим отладки.
     * @param {...any} args Аргументы для вывода в консоль.
     */
    function debugLog(...args) {
        if (isDebug) {
            console.log('[VK Music Exporter]', ...args);
        }
    }

    /**
     * Заполняет строку-шаблон данными из объекта.
     * @param {string} template Строка с плейсхолдерами вида {{key}}.
     * @param {object} data Объект с данными для вставки.
     * @returns {string} Отформатированная строка.
     */
    function renderTemplate(template, data) {
        return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
            return data.hasOwnProperty(key) ? data[key] : match;
        });
    }
    // --- СЕЛЕКТОРЫ ---
    // Селектор для блока действий над плейлистом (там где кнопка "Перемешать")
    const actionsContainerSelector = '.audio_page__actions';
    // Селектор для одного ряда (трека) в плейлисте
    const trackRowSelector = '.audio_row';
    // Селектор для контейнера с кнопками действий у трека (сниппет, редактировать, добавить и т.д.)
    const trackActionsSelector = '.audio_row__actions';


    /**
     * Главная функция экспорта плейлиста.
     * Собирает информацию о всех треках на странице и сохраняет в файл.
     */
    async function exportPlaylistToList() {
        const scroll = (top) => window.scrollTo({ top, behavior: 'smooth' });
        const delay = (ms) => new Promise((r) => setTimeout(r, ms));

        /**
         * Прокручивает страницу до конца, чтобы загрузить все треки в плейлисте.
         */
        async function scrollPlaylist() {
            const spinner = document.querySelector('.CatalogBlock__autoListLoader');
            let lastHeight = 0;
            while (true) {
                const scrollHeight = document.body.scrollHeight;
                if (scrollHeight === lastHeight) {
                    if (!spinner || spinner.style.display === 'none' || spinner.hidden) {
                        break;
                    }
                }
                lastHeight = scrollHeight;
                scroll(scrollHeight);
                await delay(1000);
            }
        }

        /**
         * Собирает информацию о треках со страницы.
         * @returns {object[]} Массив объектов с данными о треках.
         */
        function parsePlaylist() {
            const trackNodes = [...document.querySelectorAll(trackRowSelector)];
            const totalSongs = trackNodes.length;
            const songs = trackNodes.map((songNode, index) => {
                const title = songNode.querySelector('.audio_row__title_inner')?.textContent.trim();
                const artist = songNode.querySelector('.audio_row__performers')?.textContent.trim();
                const duration = songNode.querySelector('.audio_row__duration')?.textContent.trim();
                const id = songNode.dataset.fullId;
                if (!artist || !title || !id) return null;
                return { artist, title, duration, id, index: index + 1, reverseIndex: totalSongs - index };
            }).filter(Boolean); // убираем null
            return songs;
        }

        /**
         * Сохраняет текстовое содержимое в файл.
         * @param {string} filename Имя файла для сохранения.
         * @param {string} content Содержимое файла.
         */
        function saveToFile(filename, content) {
            const data = content.replace(/\n/g, '\r\n');
            const blob = new Blob([data], { type: 'text/plain' });
            const link = document.createElement('a');
            link.download = filename;
            link.href = URL.createObjectURL(blob);
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }

        // --- Основная логика экспорта ---
        console.log('Начинаем экспорт плейлиста...');
        await scrollPlaylist();
        console.log('Прокрутка завершена, парсим треки...');
        const songObjects = parsePlaylist();
        if (songObjects.length === 0) {
            console.log('Плейлист пуст или не удалось найти треки. Возможно, селекторы устарели.');
        } else {
            const list = songObjects.map(song => renderTemplate(exportTemplate, song));
            saveToFile('vk-playlist.txt', list.join('\n'));
            console.log(`Сохранено ${list.length} композиций.`);
        }
    }

    /**
     * Добавляет кнопки управления (экспорт, переключатель копирования) в заголовок плейлиста.
     */
    function addHeaderButtons() {
        const actionsContainerEl = document.querySelector(actionsContainerSelector);

        // Усиленная проверка: если кнопки уже есть где-либо (в новом или старом месте), ничего не делаем.
        if (!actionsContainerEl || document.querySelector('.r3-button-container')) {
            debugLog('Контейнер заголовка не найден или кнопки уже существуют.');
            return false;
        }
        debugLog('Найден контейнер для кнопок, добавляем свои.', actionsContainerEl);
        
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'r3-button-container';
        // Стилизуем контейнер, чтобы он вписался в ряд с остальными кнопками
        buttonContainer.style.display = 'contents'; // Позволяет дочерним элементам вести себя как прямым потомкам родителя .audio_page__actions

        // --- Переключатель для кнопок копирования ---
        const toggleWrapper = document.createElement('div');
        toggleWrapper.className = 'audio_page__shuffle_all'; // Используем тот же класс-обертку
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'audio_page__shuffle_all_button r3-toggle-btn'; // Используем тот же класс для стилизации

        // Определяем тексты для кнопки и подсказок
        const showText = 'Показать кнопку копирования';
        const hideText = 'Скрыть кнопку копирования';

        // Функция для обновления текста, подсказки и стиля кнопки
        function updateToggleBtnState() {
            const isActive = showCopyButtons;
            toggleBtn.title = isActive ? `${hideText} у каждого трека` : `${showText} у каждого трека`;
            toggleBtn.innerHTML = `<div class="audio_page_shuffle_all_icon">${svgCopyBtn}</div>${isActive ? hideText : showText}`;
            toggleBtn.classList.toggle('r3-toggle-btn--active', isActive);
        }

        const toggleInput = document.createElement('input');
        toggleInput.type = 'checkbox';
        toggleInput.checked = showCopyButtons;
        toggleInput.style.display = 'none'; // Скрываем сам чекбокс

        toggleInput.addEventListener('change', () => {
            showCopyButtons = toggleInput.checked;
            localStorage.setItem('r3_vk_show_copy_buttons', showCopyButtons);
            updateToggleBtnState(); // Обновляем состояние кнопки
            addCopyButtonsToTracks(); // Обновляем видимость кнопок
        });
        
        updateToggleBtnState(); // Устанавливаем начальное состояние
        toggleBtn.addEventListener('click', () => toggleInput.click()); // Триггерим клик по скрытому чекбоксу
        toggleWrapper.appendChild(toggleInput);
        toggleWrapper.appendChild(toggleBtn);
        buttonContainer.appendChild(toggleWrapper);

        // --- Кнопка экспорта ---
        const exportWrapper = document.createElement('div');
        exportWrapper.className = 'audio_page__shuffle_all'; // Используем тот же класс-обертку
        const exportBtn = document.createElement('button');
        exportBtn.className = 'audio_page__shuffle_all_button'; // Используем тот же класс для стилизации
        exportBtn.title = 'Экспортировать весь плейлист в текстовый файл';
        exportBtn.innerHTML = `<div class="audio_page_shuffle_all_icon">${svgExportBtn}</div>Экспорт в TXT`;
        exportBtn.addEventListener('click', exportPlaylistToList);
        exportWrapper.appendChild(exportBtn);
        buttonContainer.appendChild(exportWrapper);
        
        // --- Кнопка Настроек ---
        const settingsWrapper = document.createElement('div');
        settingsWrapper.className = 'audio_page__shuffle_all';
        const settingsBtn = document.createElement('button');
        settingsBtn.className = 'audio_page__shuffle_all_button';
        settingsBtn.title = 'Настройки шаблонов';
        settingsBtn.innerHTML = `<div class="audio_page_shuffle_all_icon">${svgSettingsBtn}</div>Настройки`;
        settingsWrapper.appendChild(settingsBtn);
        buttonContainer.appendChild(settingsWrapper);
        
        actionsContainerEl.appendChild(buttonContainer);

        // --- Панель настроек (изначально скрыта) ---
        const settingsPanel = document.createElement('div');
        settingsPanel.className = 'r3-settings-panel';
        settingsPanel.innerHTML = `
            <div class="r3-settings-row">
                <label for="r3-export-template">Шаблон экспорта</label>
                <div class="r3-input-wrapper">
                    <input type="text" id="r3-export-template" value="${exportTemplate}">
                    <button class="r3-reset-btn" data-target="export" title="Сбросить шаблон по умолчанию">${svgResetBtn}</button>
                </div>
            </div>
            <div class="r3-settings-row">
                <label for="r3-copy-template">Шаблон копирования</label>
                <div class="r3-input-wrapper">
                    <input type="text" id="r3-copy-template" value="${copyTemplate}">
                    <button class="r3-reset-btn" data-target="copy" title="Сбросить шаблон по умолчанию">${svgResetBtn}</button>
                </div>
            </div>
            <div class="r3-settings-help">
                <b>Доступные переменные:</b>
                <br>
                Экспорт: <code>{{artist}}</code>, <code>{{title}}</code>, <code>{{duration}}</code>, <code>{{id}}</code>, <code>{{index}}</code>, <code>{{reverseIndex}}</code>
                <br>
                Копирование: <code>{{artist}}</code>, <code>{{title}}</code>, <code>{{duration}}</code>, <code>{{id}}</code>
            </div>
        `;
        actionsContainerEl.insertAdjacentElement('afterend', settingsPanel);

        // Логика для кнопки настроек
        settingsBtn.addEventListener('click', () => {
            settingsPanel.classList.toggle('r3-settings-panel--visible');
        });

        // Логика для инпутов
        const exportInput = document.getElementById('r3-export-template');
        const copyInput = document.getElementById('r3-copy-template');

        exportInput.addEventListener('input', (e) => {
            exportTemplate = e.target.value;
            localStorage.setItem('r3_vk_export_template', exportTemplate);
            debugLog('Шаблон экспорта обновлен:', exportTemplate);
        });

        copyInput.addEventListener('input', (e) => {
            copyTemplate = e.target.value;
            localStorage.setItem('r3_vk_copy_template', copyTemplate);
            debugLog('Шаблон копирования обновлен:', copyTemplate);
        });

        // Логика для кнопок сброса
        settingsPanel.querySelectorAll('.r3-reset-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget.dataset.target;
                if (target === 'export') {
                    exportInput.value = defaultExportTemplate;
                    exportInput.dispatchEvent(new Event('input')); // триггерим событие, чтобы сохранить
                } else if (target === 'copy') {
                    copyInput.value = defaultCopyTemplate;
                    copyInput.dispatchEvent(new Event('input')); // триггерим событие, чтобы сохранить
                }
            });
        });


        return true; // Кнопки успешно добавлены
    }

    /**
     * Добавляет или удаляет кнопки копирования для всех треков на странице.
     */
    function addCopyButtonsToTracks() {
        const tracks = document.querySelectorAll(trackRowSelector);
        debugLog(`Найдено треков: ${tracks.length}. Режим копирования: ${showCopyButtons}`);

        tracks.forEach(track => {
            const existingBtn = track.querySelector('.r3-copy-btn');

            if (showCopyButtons) {
                if (!existingBtn) {
                    const infoContainer = track.querySelector(trackActionsSelector);
                    if (infoContainer) {
                        const copyBtn = document.createElement('button');
                        copyBtn.innerHTML = svgCopyBtn;
                        copyBtn.className = 'r3-copy-btn';
                        copyBtn.title = 'Копировать информацию о треке';
                        
                        copyBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            const title = track.querySelector('.audio_row__title_inner')?.textContent.trim();
                            const artist = track.querySelector('.audio_row__performers')?.textContent.trim();
                            const duration = track.querySelector('.audio_row__duration')?.textContent.trim();
                            const id = track.dataset.fullId;
                            if (artist && title && id) {
                                const fullTitle = renderTemplate(copyTemplate, { artist, title, duration, id });
                                navigator.clipboard.writeText(fullTitle).then(() => {
                                    console.log(`Скопировано: ${fullTitle}`);
                                    const originalContent = copyBtn.innerHTML;
                                    copyBtn.textContent = '✓';
                                    copyBtn.style.color = '#4bb34b';
                                    setTimeout(() => {
                                        copyBtn.innerHTML = originalContent;
                                        copyBtn.style.color = 'currentColor';
                                    }, 1500);
                                }).catch(err => {
                                    debugLog('Ошибка копирования:', err);
                                });
                            }
                        });
                        infoContainer.prepend(copyBtn);
                    }
                }
            } else {
                if (existingBtn) {
                    existingBtn.remove();
                }
            }
        });
    }

    /**
     * Главная функция, которая запускается при изменениях на странице.
     * Проверяет наличие нужных элементов и добавляет кнопки.
     */
    function run() {
        addHeaderButtons();
        addCopyButtonsToTracks();
    }

    /**
     * Добавляет стили для кастомных элементов.
     */
    function addStyles() {
        const styles = `
            .r3-copy-btn {
                background: none;
                border: none;
                cursor: pointer;
                padding: 0 8px;
                opacity: 0.6;
                transition: opacity 0.2s, color 0.2s;
                font-weight: bold;
            }
            .r3-copy-btn:hover { opacity: 1; }
            .r3-toggle-btn.r3-toggle-btn--active {
                color: var(--vkui--color_text_accent_themed) !important;
            }
            .r3-settings-panel {
                display: none;
                background-color: var(--vkui--color_background_content);
                padding: 12px;
                border-radius: 8px;
                margin-top: 12px;
                border: 1px solid var(--vkui--color_separator_primary);
            }
            .r3-settings-panel--visible {
                display: block;
            }
            .r3-settings-row {
                display: flex;
                align-items: center;
                margin-bottom: 8px;
            }
            .r3-settings-row label {
                flex-shrink: 0;
                margin-right: 10px;
                min-width: 140px;
            }
            .r3-input-wrapper {
                display: flex;
                align-items: center;
                width: 100%;
            }
            .r3-input-wrapper input {
                width: 100%;
                margin-right: 4px;
            }
            .r3-reset-btn {
                background: none;
                border: none;
                cursor: pointer;
                padding: 4px;
                opacity: 0.5;
                transition: opacity 0.2s;
                display: flex;
                align-items: center;
                justify-content: center;
                color: var(--vkui--color_icon_secondary);
            }
            .r3-settings-help { font-size: 12px; opacity: 0.7; margin-top: 10px; }
            .r3-settings-help code { background-color: var(--vkui--color_background_secondary); padding: 2px 4px; border-radius: 4px; }
        `;
        const styleSheet = document.createElement("style");
        styleSheet.type = "text/css";
        styleSheet.innerText = styles;
        document.head.appendChild(styleSheet);
    }

    // --- ИНИЦИАЛИЗАЦИЯ ---

    debugLog('Скрипт запущен.');
    addStyles();

    // Запускаем проверку сразу после загрузки скрипта
    setTimeout(run, 500);

    // Наблюдатель за изменениями в DOM для SPA
    const observer = new MutationObserver(() => {
        // Используем requestAnimationFrame для оптимизации и избежания лишних вызовов
        if (!observer.scheduled) {
            observer.scheduled = true;
            requestAnimationFrame(() => {
                run();
                observer.scheduled = false;
            });
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });

})();
