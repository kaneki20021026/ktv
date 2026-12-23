
            // 生成或獲取裝置 ID
            function getDeviceId() {
                let deviceId = localStorage.getItem('ktv_device_id');
                if (!deviceId) {
                    deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                    localStorage.setItem('ktv_device_id', deviceId);
                }
                return deviceId;
            }

            // The browser ID is shared. Playback echoes belong to one page only.
            function newSessionId() {
                return globalThis.crypto?.randomUUID?.() || Date.now() + '_' + Math.random().toString(36).slice(2);
            }

            // Decode only entity tokens, never interpret a title as HTML markup.
            function decodeTitle(value) {
                const node = document.createElement('textarea');
                return String(value ?? '').replace(/&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi, token => {
                    node.innerHTML = token;
                    return node.value;
                });
            }
            function normalizeSongTitles(items) {
                return Array.isArray(items) ? items.map(song => song && typeof song === 'object' ? {
                    ...song,
                    songName: decodeTitle(song.songName),
                    ...(typeof song.channelTitle === 'string' ? {channelTitle: decodeTitle(song.channelTitle)} : {})
                } : song) : items;
            }
            function escapeText(value) {
                const node = document.createElement('span');
                node.textContent = String(value);
                return node.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
            }
