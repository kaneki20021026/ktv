
            // YouTube 搜尋功能 - 使用 AppState 管理狀態
            function pastedVideoId(value) {
                try {
                    const u=new URL(value.trim().replace(/^(?=(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/)/i,'https://'));
                    if(!['https:','http:'].includes(u.protocol))return null;
                    const host=u.hostname.toLowerCase();
                    const id=host==='youtu.be'?u.pathname.split('/')[1]:
                        ['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com'].includes(host)?
                        (u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/]+)/)?.[1]):null;
                    return /^[\w-]{11}$/.test(id||'')?id:null;
                }catch{return null;}
            }
            function refreshQueuedSearchTags(){
                const waiting=new Set(AppState.queue.slice(AppState.currentSongIndex+1).map(s=>extractVideoId(s.url)));
                document.querySelectorAll('#searchResults .search-result-item').forEach(row=>{
                    const id=row.querySelector('.search-result-add-btn')?.dataset.videoId;
                    const tag=row.querySelector('.queued-search-tag');
                    if(tag)tag.hidden=!waiting.has(id);
                });
            }

            function cancelLiveSearch(){
                clearTimeout(searchTimer);searchTimer=0;
                ++searchRequest;searchController?.abort();searchController=null;pendingSearchKey=null;
                document.getElementById('searchBtn').disabled=false;
                document.getElementById('pagination').style.display='none';
            }
            async function searchYouTube(query, pageToken = null, targetPage = 1) {
                query=query.trim();
                clearTimeout(searchTimer);searchTimer=0;
                const key=JSON.stringify([query,pageToken,targetPage]);
                if(query && (pendingSearchKey===key || completedSearchKey===key))return;
                searchController?.abort();searchController=null;
                const request=++searchRequest;
                pendingSearchKey=null;completedSearchKey=null;
                const searchButton=document.getElementById('searchBtn');
                const searchIcon=searchButton.querySelector('#searchBtnText');
                const normalIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5"/></svg>';
                if(!query){Object.assign(AppState.search,{currentQuery:'',currentPage:1,results:[],nextPageToken:null,prevPageToken:null});searchButton.disabled=false;searchIcon.innerHTML=normalIcon;document.getElementById('searchResults').innerHTML='<div class="hint">搜尋歌曲或貼上 YouTube 連結</div>';document.getElementById('pagination').style.display='none';return;}
                const videoId=pastedVideoId(query);
                pendingSearchKey=key;
                const controller=new AbortController();searchController=controller;
                searchButton.disabled=false;
                searchIcon.innerHTML='<span class="loading"></span>';
                document.getElementById('pagination').style.display='none';
                try {
                    if(!videoId && /^(?:https?:\/\/|(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/)/i.test(query))throw new Error('YouTube 連結無效，請確認影片網址');
                    let apiUrl = videoId ? `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${YOUTUBE_API_KEY}` : `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=20&q=${encodeURIComponent(query)}&type=video&key=${YOUTUBE_API_KEY}`;
                    if (pageToken && !videoId) {
                        apiUrl += `&pageToken=${pageToken}`;
                    }

                    const response = await fetch(apiUrl,{signal:controller.signal});

                    const data = await response.json();
                    if (!response.ok || data.error) {
                        const reason = data.error?.errors?.[0]?.reason || '';
                        throw new Error(/quotaExceeded|dailyLimitExceeded/i.test(reason) ? 'YouTube 搜尋額度已用完，暫時可使用貼上連結點歌' : `YouTube 搜尋失敗（HTTP ${response.status}）`);
                    }
                    if(request!==searchRequest)return;
                    AppState.search.currentQuery=query;
                    AppState.search.currentPage=targetPage;
                    AppState.search.results = videoId?(data.items||[]).map(item=>({...item,id:{videoId:item.id}})):(data.items||[]);
                    AppState.search.nextPageToken = data.nextPageToken || null;
                    AppState.search.prevPageToken = data.prevPageToken || null;

                    completedSearchKey=key;
                    displaySearchResults(AppState.search.results);
                    updatePagination();
                    if(videoId)document.getElementById("pagination").style.display="none";
                } catch (error) {
                    if(request!==searchRequest)return;
                    console.error('Search error:', error);
                    const searchResults = AppState.domCache.get('searchResults');
                    searchResults.innerHTML = '<div class="hint">' + escapeText(error.message.startsWith('YouTube') ? error.message : '搜尋失敗，請稍後再試') + '</div>';
                    document.getElementById('pagination').style.display = 'none';
                } finally {
                    if(request===searchRequest){pendingSearchKey=null;searchController=null;searchIcon.innerHTML=normalIcon;searchButton.disabled=false;}
                }
            }

            // 換頁
            function changePage(direction) {
                if (direction > 0 && AppState.search.nextPageToken) {
                    searchYouTube(AppState.search.currentQuery, AppState.search.nextPageToken, AppState.search.currentPage+1);
                } else if (direction < 0 && AppState.search.prevPageToken) {
                    searchYouTube(AppState.search.currentQuery, AppState.search.prevPageToken, AppState.search.currentPage-1);
                }
            }

            // 更新分頁按鈕
            function updatePagination() {
                const pagination = AppState.domCache.get('pagination');
                const prevBtn = AppState.domCache.get('prevPageBtn');
                const nextBtn = AppState.domCache.get('nextPageBtn');
                const pageInfo = AppState.domCache.get('pageInfo');

                if (AppState.search.results.length > 0) {
                    pagination.style.display = 'flex';
                    prevBtn.disabled = !AppState.search.prevPageToken;
                    nextBtn.disabled = !AppState.search.nextPageToken;
                    pageInfo.textContent = `第 ${AppState.search.currentPage} 頁`;
                } else {
                    pagination.style.display = 'none';
                }
            }

            // 顯示搜尋結果
            function displaySearchResults(items) {
                const searchResults = AppState.domCache.get('searchResults');

                if (!items || items.length === 0) {
                    searchResults.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--muted);">沒有找到相關影片</div>';
                    const pagination = AppState.domCache.get('pagination');
                    pagination.style.display = 'none';
                    return;
                }

                searchResults.innerHTML = items.map(item => {
                    const videoId = item.id.videoId;
                    const title = escapeText(decodeTitle(item.snippet.title));
                    const channelTitle = escapeText(decodeTitle(item.snippet.channelTitle));
                    const thumbnailUrl = item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || getThumbnailUrl(videoId);
                    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

                    // 移除「已存在」檢查，允許同一首歌加入多次
                    const buttonHTML = `<button class="search-result-add-btn" data-video-id="${videoId}" data-video-url="${videoUrl}" data-video-title="${title}" data-channel-title="${channelTitle}" aria-label="加入歌曲"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`;

                    return `
                        <div class="search-result-item">
                            <span class="queued-search-tag" hidden>已點</span>
                            <div class="search-result-thumbnail" data-video-url="${videoUrl}" style="cursor: pointer;">
                                <img src="${escapeText(thumbnailUrl)}" alt="${title}">
                            </div>
                            <div class="search-result-info">
                                <h4>${title}</h4>
                                <p>${channelTitle}</p>
                            </div>
                            ${buttonHTML}
                        </div>
                    `;
                }).join('');

                refreshQueuedSearchTags();
                // 為縮圖添加點擊事件 - 在 YouTube 預覽
                document.querySelectorAll('.search-result-thumbnail').forEach(thumbnail => {
                    thumbnail.addEventListener('click', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        const url = this.getAttribute('data-video-url');
                        if (url) {
                            // 使用 <a> 標籤模擬點擊，更可靠
                            const link = document.createElement('a');
                            link.href = url;
                            link.target = '_blank';
                            link.rel = 'noopener noreferrer';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        }
                    });
                });

                // 為每個按鈕添加事件監聽器
                document.querySelectorAll('.search-result-add-btn').forEach(btn => {
                    btn.addEventListener('click', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        const url = this.getAttribute('data-video-url');
                        const title = this.getAttribute('data-video-title');
                        addSongFromSearch(url, title, this);
                    });
                });
            }

            // 從搜尋結果加入歌曲
            async function addSongFromSearch(url, title, button) {
                try {
                    // 檢查是否已經在隊列中
                    const videoId = extractVideoId(url);

                    // 更新按鈕狀態為載入中
                    const originalHTML = button.innerHTML;
                    button.textContent = '…';
                    button.disabled = true;

                    // 等待歌曲添加完成
                    await addSong({
                        songName: title,
                        channelTitle: button.getAttribute("data-channel-title") || "",
                        url: url,
                        addedAt: new Date().toISOString()
                    }, true); // 傳遞 fromSearch = true

                    // 成功動畫
                    button.classList.add('added');
                    button.innerHTML = '✓';

                    console.log('✅ 歌曲已成功從搜尋結果加入:', title);

                    // 添加成功的視覺反饋
                    setTimeout(() => {
                        button.classList.remove('added');
                        button.disabled = false;
                        button.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
                    }, 600);
                } catch (error) {
                    console.error('❌ 加入歌曲失敗:', error);
                    button.innerHTML = '×';

                    // 3秒後恢復按鈕
                    setTimeout(() => {
                        button.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

                        button.disabled = false;
                    }, 3000);
                }
            }

            function syncSearchClear(){clearSongSearch.hidden=!liveSearchInput.value.length;}

            function scheduleLiveSearch(){
                if(composingSearch)return;
                const query=liveSearchInput.value.trim();
                clearTimeout(searchTimer);searchTimer=0;
                const key=JSON.stringify([query,null,1]);
                if(query&&(pendingSearchKey===key||completedSearchKey===key))return;
                cancelLiveSearch();completedSearchKey=null;
                searchYouTube(query);
            }
