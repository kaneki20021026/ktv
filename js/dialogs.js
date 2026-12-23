            function showKtvNotice(options){
                const task=()=>new Promise(resolve=>{
                    const dialog=byId('ktvNotice'),accept=byId('noticeAccept'),cancel=byId('noticeCancel'),close=byId('noticeClose');
                    const previous=document.activeElement;
                    byId('noticeHeading').textContent=options.heading;
                    byId('noticeTitle').textContent=options.title;
                    byId('noticeBody').textContent=options.body||'';
                    byId('noticeBody').hidden=!options.body;
                    byId('noticeNote').textContent=options.note||'';
                    byId('noticeNote').hidden=!options.note;
                    byId('noticeIcon').innerHTML=options.success?'<path d="m13 24 8 8 15-17" fill="none" stroke="#608B50" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>':'<path d="M21 7Q24 2 27 7L43 35Q46 41 40 41H8Q2 41 5 35Z" stroke="#D64C40" stroke-width="2.7" stroke-linejoin="round" fill="none"/><path d="M24 17V27" stroke="#D64C40" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="34" r="1.8" fill="#D64C40"/>';
                    cancel.hidden=!options.confirm;
                    accept.textContent=options.accept||(options.confirm?'確認':'完成');
                    let answer=false;
                    accept.onclick=()=>{answer=true;dialog.close();};
                    cancel.onclick=close.onclick=()=>dialog.close();
                    dialog.oncancel=e=>{e.preventDefault();dialog.close();};
                    dialog.onclick=e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();};
                    dialog.addEventListener('close',()=>{if(previous?.isConnected)previous.focus({preventScroll:true});resolve(answer);},{once:true});
                    dialog.showModal();
                    (options.confirm?cancel:accept).focus({preventScroll:true});
                });
                const result=noticeQueue.then(task);
                noticeQueue=result.catch(()=>{});
                return result;
            }

            function positionQrButton() {
                if (qrMobile.matches) qrHeader.insertBefore(qrCodeBtn, qrHome);
                else qrHome.appendChild(qrCodeBtn);
            }

function returnToList(){const tab=AppState.currentTab||'queue';document.querySelectorAll('#songListModal .tab-content').forEach(p=>p.classList.toggle('active',p.id===tab+'Tab'));document.querySelectorAll('#songListModal .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));}
