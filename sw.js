:root{--bg:#f4f6fa;--nav:#101a2b;--nav2:#18253b;--text:#192438;--muted:#718096;--line:#e7ebf1;--blue:#3569e8;--green:#15966a;--red:#d84d5a;--card:#fff}*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:var(--bg);color:var(--text)}button{font:inherit;cursor:pointer}.app-shell{min-height:100vh;display:flex}.sidebar{width:248px;background:var(--nav);color:white;padding:25px 16px;display:flex;flex-direction:column;flex-shrink:0}.brand{font-size:21px;font-weight:750;display:flex;align-items:center;gap:10px;padding:0 8px 32px}.brand-mark{width:32px;height:32px;background:linear-gradient(135deg,#6e91ff,#3865e6);border-radius:10px;display:grid;place-items:center;font-weight:800}.workspace{border:1px solid #2b3850;background:#17243a;padding:12px;border-radius:10px;margin:0 4px 22px}.workspace small{display:block;color:#8c9ab1;font-size:10px;letter-spacing:1px;margin-bottom:8px}.workspace strong{font-size:13px}.workspace strong span{float:right;color:#8c9ab1}.nav-item{width:100%;border:0;background:none;color:#a8b5c9;padding:12px 13px;border-radius:9px;text-align:left;display:flex;gap:13px;align-items:center;font-size:15px;margin:3px 0}.nav-item.active,.nav-item:hover{background:#243550;color:#fff}.nav-item.active{box-shadow:inset 3px 0 #6b8fff}.sidebar-bottom{margin-top:auto;border-top:1px solid #2a374e;padding:18px 5px 0;display:flex;gap:10px;align-items:center}.avatar{height:34px;width:34px;border-radius:50%;background:#344b6b;display:grid;place-items:center;font-size:12px;font-weight:bold}.sidebar-bottom strong{font-size:12px;display:block}.sidebar-bottom small{font-size:11px;color:#91a0b5}.main{flex:1;min-width:0;display:flex;flex-direction:column}.topbar{height:65px;background:#fff;border-bottom:1px solid var(--line);display:flex;align-items:center;padding:0 30px;gap:16px}.breadcrumb{font-size:13px;color:#8792a4}.breadcrumb strong{color:#263348}.top-actions{margin-left:auto;display:flex;align-items:center;gap:15px}.status{font-size:11px;color:#657286;background:#f3f5f8;padding:7px 10px;border-radius:20px}.status i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e5a62b;margin-right:6px}.icon-btn{border:0;background:transparent;color:#68758a;font-size:19px}.mobile-brand{display:none}.content{padding:30px;max-width:1400px;width:100%;margin:0 auto;flex:1}.page-heading{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:25px;gap:12px}.page-heading h1{font-size:25px;margin:0 0 6px;letter-spacing:-.5px}.page-heading p{margin:0;color:var(--muted);font-size:13px}.btn{border:0;border-radius:8px;padding:10px 14px;font-size:13px;font-weight:650}.primary{background:var(--blue);color:white}.primary:hover{background:#2856c8}.secondary{background:#eef1f6;color:#344258}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px}.stat-card,.panel{background:var(--card);border:1px solid var(--line);border-radius:13px;padding:18px}.stat-label{font-size:12px;color:var(--muted)}.stat-value{font-size:25px;font-weight:750;margin:10px 0 7px;letter-spacing:-.4px}.stat-foot{font-size:11px;color:var(--muted)}.stat-foot.positive{color:var(--green)}.stat-icon{float:right;background:#f0f4ff;color:#4d72d8;width:33px;height:33px;display:grid;place-items:center;border-radius:9px;font-size:16px}.grid-two{display:grid;grid-template-columns:1.5fr 1fr;gap:16px}.panel h2{font-size:15px;margin:0}.panel-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.panel-head small{color:var(--muted);font-size:11px}.chart{height:205px;display:flex;align-items:flex-end;gap:14px;padding:10px 8px 0;border-bottom:1px solid var(--line);background:repeating-linear-gradient(to bottom,transparent 0,transparent 48px,#edf0f5 49px,#edf0f5 50px)}.bar-group{flex:1;display:flex;align-items:flex-end;justify-content:center;height:100%;gap:5px;position:relative}.bar{width:35%;max-width:22px;border-radius:5px 5px 0 0;background:#85a4ff}.bar.second{background:#dce5ff}.bar-label{position:absolute;bottom:-23px;font-size:10px;color:#8591a2}.chart-legend{display:flex;gap:16px;margin-top:31px;color:#7c8899;font-size:11px}.chart-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;background:#85a4ff;margin-right:5px}.chart-legend i.light{background:#dce5ff}.activity{display:flex;flex-direction:column;gap:14px}.activity-row{display:flex;gap:10px;align-items:center}.activity-icon{width:34px;height:34px;border-radius:10px;background:#f1f5ff;display:grid;place-items:center;color:#5478d8}.activity-row strong{font-size:12px;display:block}.activity-row small{font-size:10px;color:var(--muted)}.activity-amount{margin-left:auto;font-size:12px;font-weight:700}.table-wrap{overflow:auto;background:white;border:1px solid var(--line);border-radius:12px}.table{width:100%;border-collapse:collapse;min-width:540px}.table th,.table td{text-align:left;padding:13px 15px;border-bottom:1px solid var(--line);font-size:12px}.table th{color:#7c8899;font-size:10px;text-transform:uppercase;letter-spacing:.6px;background:#fafbfd}.table td{color:#344258}.table tr:last-child td{border-bottom:0}.tag{padding:4px 8px;border-radius:20px;font-size:10px;background:#e9f8f1;color:#16835d}.empty{padding:40px;text-align:center;color:#7a8799;font-size:13px}.search{padding:9px 11px;border:1px solid var(--line);border-radius:8px;outline:none;font-size:12px;width:210px}.heading-actions{display:flex;gap:9px;flex-wrap:wrap}.report-note{padding:17px;background:#f6f8ff;border:1px solid #e6ebff;border-radius:10px;color:#667696;font-size:12px;line-height:1.7;margin-top:16px}footer{text-align:center;padding:16px;color:#9aa4b3;font-size:11px}footer span{padding:0 5px}dialog{border:0;border-radius:14px;width:min(420px,calc(100% - 28px));padding:0;box-shadow:0 20px 80px #17243b30}dialog::backdrop{background:#111b2b70}.modal-head{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;border-bottom:1px solid var(--line)}.modal-head h3{margin:0;font-size:16px}.modal-actions{display:flex;justify-content:flex-end;gap:9px;padding:16px 20px;border-top:1px solid var(--line)}#modal-fields{padding:18px 20px}.field{display:block;margin-bottom:14px}.field span{display:block;font-size:11px;color:#657286;margin-bottom:6px}.field input,.field select{width:100%;padding:10px;border:1px solid #dfe5ed;border-radius:8px;font-size:13px;outline:none}.mobile-nav{display:none}
@media(max-width:1000px){.cards{grid-template-columns:repeat(2,1fr)}.grid-two{grid-template-columns:1fr}.content{padding:22px}}
@media(max-width:650px){.sidebar{display:none}.topbar{height:58px;padding:0 15px}.mobile-brand{display:flex;align-items:center;gap:8px;font-weight:750;font-size:16px}.mobile-brand .brand-mark{width:27px;height:27px}.breadcrumb{display:none}.status{font-size:10px}.content{padding:19px 14px 24px}.page-heading h1{font-size:22px}.page-heading p{font-size:12px;line-height:1.5}.page-heading{align-items:center}.cards{gap:10px}.stat-card{padding:14px}.stat-value{font-size:21px}.stat-label{font-size:11px}.stat-foot{font-size:10px}.panel{padding:15px}.chart{gap:7px}.bar{max-width:17px}.search{width:100%}.heading-actions{width:100%}.heading-actions .search{flex:1}.page-heading:has(.heading-actions){flex-direction:column;align-items:stretch}.top-actions{gap:8px}.icon-btn{font-size:17px}}

/* ---- v2 additions ---- */
.actions{white-space:nowrap;text-align:right}
.link{border:0;background:none;color:var(--blue);font-size:12px;font-weight:650;padding:4px 6px;border-radius:6px}
.link:hover{background:#eef2ff}.link.danger{color:var(--red)}.link.danger:hover{background:#fff1f2}
.btn:focus-visible,.link:focus-visible,.nav-item:focus-visible,.mn-item:focus-visible,.search:focus-visible,.field input:focus-visible,.field select:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.field input:focus,.field select:focus{border-color:var(--blue)}
.field select{background:#fff}
.chart-empty{margin:10px 0 0;font-size:11px;color:var(--muted)}
.report-actions{display:flex;gap:9px;flex-wrap:wrap}
.hint{font-size:12px;color:var(--muted);margin:0 0 14px;line-height:1.6}
#toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);background:#192438;color:#fff;padding:11px 16px;border-radius:10px;font-size:13px;opacity:0;pointer-events:none;transition:.25s;z-index:50;max-width:calc(100% - 28px)}
#toast.show{opacity:1;transform:translate(-50%,0)}
@media(max-width:650px){
.mobile-nav{display:grid;grid-template-columns:repeat(6,1fr);position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--line);z-index:20;padding-bottom:env(safe-area-inset-bottom)}
.mn-item{border:0;background:none;color:#8792a4;padding:9px 0 8px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px}
.mn-item b{font-size:17px;font-weight:600}.mn-item.active{color:var(--blue)}
.content{padding-bottom:90px}footer{padding-bottom:78px}#toast{bottom:84px}
.table-wrap{-webkit-overflow-scrolling:touch}
}

/* ---- v4: marketplace, bottom menu, roles ---- */
.btn.small{padding:7px 11px;font-size:12px}
.btn.wide{width:100%}
.top-actions .icon-btn{width:36px;height:36px;border-radius:10px;font-size:19px;color:#263348;background:#f1f4f9}
.top-actions .icon-btn:disabled{opacity:.35;cursor:default}
body.logged-out .sidebar,body.logged-out .mobile-nav,body.logged-out .top-actions,body.logged-out .breadcrumb{display:none!important}
body.logged-out .topbar{justify-content:center}
body.logged-out .mobile-brand{display:flex}
.mobile-brand{display:flex;align-items:center;gap:8px;font-weight:750;font-size:16px}
.mobile-brand .brand-mark{width:27px;height:27px}
.nav-item .ic,.mn-item b{font-style:normal}
.mn-badge{background:var(--red);color:#fff;border-radius:10px;font-size:9px;padding:1px 5px;margin-left:4px}
.nav-item .badge{margin-left:auto;background:var(--red);color:#fff;border-radius:10px;font-size:10px;padding:1px 7px}
.role-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.role-pick label{border:1px solid #dfe5ed;border-radius:10px;padding:11px;text-align:center;font-size:13px;font-weight:650;cursor:pointer}
.role-pick input{display:none}
.role-pick input:checked+span{color:var(--blue)}
.role-pick label:has(input:checked){border-color:var(--blue);background:#f0f4ff}
.auth-input{padding:11px;border:1px solid #dfe5ed;border-radius:10px;font-size:14px;width:100%}
.shop-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.shop-card{background:#fff;border:1px solid var(--line);border-radius:13px;overflow:hidden;display:flex;flex-direction:column}
.shop-photo{aspect-ratio:4/3;background:#eef1f6;display:grid;place-items:center;color:#9aa4b3;font-size:34px;overflow:hidden}
.shop-photo img{width:100%;height:100%;object-fit:cover;display:block}
.shop-body{padding:12px 13px;display:flex;flex-direction:column;gap:5px;flex:1}
.shop-body h3{margin:0;font-size:15px}
.shop-price{font-weight:800;font-size:16px}
.shop-biz{font-size:12px;color:var(--muted)}
.shop-actions{display:flex;gap:7px;margin-top:auto;padding-top:8px;flex-wrap:wrap}
.shop-actions .btn,.shop-actions a.btn{flex:1;text-align:center;text-decoration:none;display:inline-block}
.stock-tag{font-size:11px;padding:3px 8px;border-radius:20px;background:#e9f8f1;color:#16835d;align-self:flex-start}
.stock-tag.out{background:#fff1ed;color:#d25a43}
.thumb{width:44px;height:44px;border-radius:8px;object-fit:cover;background:#eef1f6;display:block}
.enq{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:10px}
.enq b{font-size:12px;color:#3a5bc7;display:block;margin-bottom:3px}
.enq p{margin:0;font-size:14px;line-height:1.5;word-break:break-word}
.enq small{display:block;margin-top:6px;color:var(--muted);font-size:11px}
.enq .about{font-size:12px;color:var(--muted);margin-bottom:4px}
.plan{max-width:520px}
.plan .price{font-size:30px;font-weight:800;margin:6px 0}
.plan ul{padding-left:18px;color:#344258;font-size:13px;line-height:1.9}
.note-box{padding:14px;background:#fff8e8;border:1px solid #f3e1b0;border-radius:10px;font-size:12px;color:#7a5b10;line-height:1.6;margin-top:14px}
.search-row{display:flex;gap:9px;margin-bottom:16px}
.search-row .search{flex:1;width:auto;font-size:14px;padding:11px}
@media(max-width:650px){.mobile-nav{grid-template-columns:repeat(var(--tabs,6),1fr);overflow:hidden}.mn-item{min-width:0}.mn-item span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.top-actions .status{display:none}.shop-grid{grid-template-columns:repeat(2,1fr);gap:10px}.sidebar{display:none}.mobile-brand{display:flex}}
@media(min-width:651px){.mobile-nav{display:none!important}}
@media(min-width:651px){.mobile-brand{display:none}body.logged-out .mobile-brand{display:flex}}
