import { useEffect, useMemo, useState } from 'react'
import { LayoutDashboard, Wallet, ShoppingBag, ChartNoAxesCombined, Plus, Trash2, Check, X, PiggyBank, CalendarDays, ChevronRight, RotateCcw, CircleAlert, Download, Pencil, ArrowDownLeft, ArrowUpRight } from 'lucide-react'

type Priority = 'Критический'|'Высокий'|'Средний'|'Низкий'
type Category = 'Здоровье'|'Работа'|'Транспорт'|'Быт'|'Обучение'|'Комфорт'|'Развлечения'
type Purchase = { id: string; name: string; price: number; priority: Priority; category?: Category; necessity?: number; urgency?: number; selected: boolean; bought: boolean }
type Expense = { id: string; name: string; amount: number }
type Period = { id: string; date: string; income: number; extraIncomes?: Expense[]; fixed: Expense[]; savings: number; reserve: number; purchases: Purchase[]; spent: number; closed: boolean }
type State = { periods: Period[]; activeId: string | null }
const KEY = 'my-budget-v1'
const money = (n:number) => new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n || 0)
const uid = () => Math.random().toString(36).slice(2,10)
const emptyPeriod = ():Period => ({id:uid(),date:new Date().toISOString().slice(0,10),income:0,fixed:[],savings:0,reserve:0,purchases:[],spent:0,closed:false})
const initial:State = {periods:[emptyPeriod()],activeId:null}
function load():State {
  try { const raw=localStorage.getItem(KEY); if(raw){const s=JSON.parse(raw) as State; if(s.periods?.length){return {...s,activeId:s.activeId || s.periods.find(p=>!p.closed)?.id || s.periods[0].id}}} } catch {}
  const p=emptyPeriod(); return {periods:[p],activeId:p.id}
}
type Tab='home'|'budget'|'purchases'|'analysis'
export default function App(){
  const [data,setData]=useState<State>(load)
  const [tab,setTab]=useState<Tab>('home')
  const [purchaseName,setPurchaseName]=useState('')
  const [purchasePrice,setPurchasePrice]=useState('')
  const [category,setCategory]=useState<Category>('Быт')
  const [necessity,setNecessity]=useState('2')
  const [urgency,setUrgency]=useState('2')
  const [showCalculation,setShowCalculation]=useState(false)
  const [autoSelectImportant,setAutoSelectImportant]=useState(false)
  const [expenseName,setExpenseName]=useState('')
  const [expenseAmount,setExpenseAmount]=useState('')
  const [incomeInput,setIncomeInput]=useState('')
  const [extraIncomeName,setExtraIncomeName]=useState('')
  const [extraIncomeAmount,setExtraIncomeAmount]=useState('')
  const [showAddIncome,setShowAddIncome]=useState(false)
  const [showNewSalary,setShowNewSalary]=useState(false)
  const [showAddPurchase,setShowAddPurchase]=useState(false)
  const [showAddExpense,setShowAddExpense]=useState(false)
  const [toast,setToast]=useState('')
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(data))},[data])
  const active=data.periods.find(p=>p.id===data.activeId) || data.periods.find(p=>!p.closed) || data.periods[0]
  const fixedTotal=active.fixed.reduce((s,e)=>s+e.amount,0)
  const extraIncomeTotal=(active.extraIncomes||[]).reduce((s,e)=>s+e.amount,0)
  const totalIncome=active.income+extraIncomeTotal
  const available=Math.max(0,totalIncome-fixedTotal-active.savings-active.reserve-active.spent)
  const purchaseBudget=totalIncome-fixedTotal-active.savings-active.reserve-active.spent
  const selectedTotal=active.purchases.filter(p=>p.selected&&!p.bought).reduce((s,p)=>s+p.price,0)
  const remaining=purchaseBudget-selectedTotal
  const selectedCount=active.purchases.filter(p=>p.selected&&!p.bought).length
  const allSpent=active.spent+active.purchases.filter(p=>p.bought).reduce((s,p)=>s+p.price,0)
  const updateActive=(fn:(p:Period)=>Period)=>setData(d=>({...d,periods:d.periods.map(p=>p.id===active.id?fn(p):p)}))
  const notify=(s:string)=>{setToast(s);setTimeout(()=>setToast(''),2500)}
  const startSalary=()=>{
    const income=Number(incomeInput)
    if(!income || income<=0){notify('Укажи сумму зарплаты');return}
    const p:Period={...emptyPeriod(),income}
    setData(d=>({periods:[...d.periods.map(x=>x.id===active.id?{...x,closed:true}:x),p],activeId:p.id}))
    setIncomeInput('');setShowNewSalary(false);setTab('home');notify('Новый бюджетный период создан')
  }
  const getPriority=(p:Pick<Purchase,'name'|'category'|'necessity'|'urgency'|'priority'>):Priority=>{
    const name=(p.name||'').toLocaleLowerCase('ru-RU').replaceAll('ё','е').replace(/[^а-яa-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()
    // Обязательные жилищные платежи имеют приоритет независимо от выбранной категории и ответов.
    const housingPatterns=[/аренд/,/квартир/,/съем жилья/,/снять жиль/,/жиль/,/коммунал/,/ипотек/,/квартплат/,/оплат[аы] жилья/,/плата за жиль/,/плата за квартиру/]
    if(housingPatterns.some(pattern=>pattern.test(name))) return 'Критический'
    if(p.necessity===undefined || p.urgency===undefined || !p.category) return p.priority || 'Средний'
    const categoryScore:Record<Category,number>={Здоровье:3,Работа:3,Транспорт:2,Быт:2,Обучение:1,Комфорт:0,Развлечения:-1}
    const score=(categoryScore[p.category] ?? 0)+Number(p.necessity)+Number(p.urgency)
    return score>=8?'Критический':score>=6?'Высокий':score>=4?'Средний':'Низкий'
  }
  const priorityRank:Record<Priority,number>={'Критический':0,'Высокий':1,'Средний':2,'Низкий':3}
  const importantPurchases=active.purchases.filter(p=>!p.bought && ['Критический','Высокий'].includes(getPriority(p)))
  const importantTotal=importantPurchases.reduce((sum,p)=>sum+p.price,0)
  const sortedPurchases=[...active.purchases].sort((a,b)=>priorityRank[getPriority(a)]-priorityRank[getPriority(b)] || (b.urgency||0)-(a.urgency||0))
  const addPurchase=()=>{
    const price=Number(purchasePrice)
    if(!purchaseName.trim()||!price||price<=0){notify('Заполни название и цену');return}
    updateActive(p=>({...p,purchases:[...p.purchases,{id:uid(),name:purchaseName.trim(),price,priority:getPriority({name:purchaseName.trim(),category,necessity:Number(necessity),urgency:Number(urgency),priority:'Средний'}),category,necessity:Number(necessity),urgency:Number(urgency),selected:false,bought:false}]}))
    setPurchaseName('');setPurchasePrice('');setCategory('Быт');setNecessity('2');setUrgency('2');setShowAddPurchase(false)
  }
  const addExtraIncome=()=>{
    const amount=Number(extraIncomeAmount)
    if(!extraIncomeName.trim()||!amount||amount<=0){notify('Укажи источник и сумму дополнительного дохода');return}
    updateActive(p=>({...p,extraIncomes:[...(p.extraIncomes||[]),{id:uid(),name:extraIncomeName.trim(),amount}]}))
    setExtraIncomeName('');setExtraIncomeAmount('');setShowAddIncome(false);notify('Дополнительный доход добавлен')
  }
  const addExpense=()=>{
    const amount=Number(expenseAmount)
    if(!expenseName.trim()||!amount||amount<=0){notify('Заполни название и сумму');return}
    updateActive(p=>({...p,fixed:[...p.fixed,{id:uid(),name:expenseName.trim(),amount}]}))
    setExpenseName('');setExpenseAmount('');setShowAddExpense(false)
  }
  const patchPurchase=(id:string,patch:Partial<Purchase>)=>{setAutoSelectImportant(false);updateActive(p=>({...p,purchases:p.purchases.map(x=>x.id===id?{...x,...patch}:x)}))}
  const purchaseOptions=useMemo(()=>active.purchases.filter(p=>!p.bought),[active.purchases])
  const exportData=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='my-budget-backup.json';a.click();URL.revokeObjectURL(url)}
  const reset=()=>{if(confirm('Удалить все данные MY BUDGET на этом устройстве? Это действие нельзя отменить.')){const p=emptyPeriod();setData({periods:[p],activeId:p.id});notify('Данные очищены')}}
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark">M</div><div><b>MY BUDGET</b><span>Личный финансовый план</span></div></div><button className="icon-btn" title="Экспорт данных" onClick={exportData}><Download size={18}/></button></header>
    <div className="workspace">
    <nav className="app-nav" aria-label="Основная навигация">{([['home','Главная',LayoutDashboard],['budget','Бюджет',Wallet],['purchases','Покупки',ShoppingBag],['analysis','Анализ',ChartNoAxesCombined]] as const).map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><Icon size={20}/><span>{label}</span></button>)}</nav>
    <main className="main">
      {tab==='home'&&<section className="page">
        <div className="page-heading"><div><p className="eyebrow">ТВОИ ФИНАНСЫ</p><h1>Обзор бюджета</h1></div><button className="primary small" onClick={()=>setShowNewSalary(true)}><Plus size={16}/> Зарплата</button></div>
        <div className="hero-card"><div className="hero-top"><span>Доступно на покупки</span><span className="period-pill"><CalendarDays size={13}/>{new Date(active.date+'T00:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</span></div><div className="hero-amount">{money(Math.max(0,purchaseBudget))}</div><div className="hero-sub">После обязательных расходов, накоплений и резерва</div><div className="progress-track"><div style={{width:`${totalIncome>0?Math.min(100,Math.max(0,(selectedTotal/Math.max(1,totalIncome-fixedTotal-active.savings-active.reserve))*100)):0}%`}}/></div><div className="hero-foot"><span>Выбрано покупок: {money(selectedTotal)}</span><b>{selectedCount} шт.</b></div></div>
        <div className="metric-grid"><Metric label="Доход" value={money(totalIncome)} icon={<ArrowDownLeft size={17}/>} tone="green"/><Metric label="Обязательные" value={money(fixedTotal)} icon={<ArrowUpRight size={17}/>} tone="orange"/><Metric label="Накопления" value={money(active.savings)} icon={<PiggyBank size={17}/>} tone="blue"/><Metric label="Резерв" value={money(active.reserve)} icon={<Wallet size={17}/>} tone="purple"/></div>
        <div className="section-title"><div><h2>План покупок</h2><p>Выбирай, что хочешь купить сейчас</p></div><button className="text-btn" onClick={()=>setTab('purchases')}>Все <ChevronRight size={16}/></button></div>
        {purchaseOptions.length===0?<Empty icon={<ShoppingBag/>} title="Список пока пуст" text="Добавь желаемые покупки, чтобы сравнить их с бюджетом." action={()=>{setTab('purchases');setShowAddPurchase(true)}}/>:
          <div className="purchase-list">{purchaseOptions.slice(0,3).map(p=><PurchaseRow key={p.id} p={p} onToggle={()=>patchPurchase(p.id,{selected:!p.selected})} onDelete={()=>updateActive(x=>({...x,purchases:x.purchases.filter(y=>y.id!==p.id)}))}/>)}</div>}
        {selectedTotal>Math.max(0,purchaseBudget)&&<div className="warning"><CircleAlert size={18}/><div><b>Бюджет превышен</b><span>Убери одну или несколько покупок. Не хватает {money(selectedTotal-purchaseBudget)}.</span></div></div>}
        <div className="decision-card"><div className="decision-icon"><Check size={18}/></div><div><b>{selectedCount?`Выбрано ${selectedCount} ${plural(selectedCount,'покупка','покупки','покупок')}`:'Пока ничего не выбрано'}</b><span>{selectedCount?`После покупок останется ${money(remaining)}.`:'Отметь товары, которые рассматриваешь к покупке.'}</span></div></div>
      </section>}
      {tab==='budget'&&<section className="page"><div className="page-heading"><div><p className="eyebrow">БЮДЖЕТНЫЙ ПЕРИОД</p><h1>Бюджет</h1><p className="budget-month">{new Date(active.date+'T00:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</p></div><button className="primary small" onClick={()=>setShowNewSalary(true)}><Plus size={16}/> Зарплата</button></div>
        <div className="panel income-panel"><div className="panel-title"><div><h2>Зарплата</h2><p>Основной доход за период</p></div><span className="big-value">{money(active.income)}</span></div><div className="income-extra-head"><div><b>Дополнительные доходы</b><span>Подработки, премии, разовые поступления</span></div><button className="round-add" onClick={()=>setShowAddIncome(true)}><Plus size={18}/></button></div>{(active.extraIncomes||[]).length>0&&( <div className="income-extra-list">{(active.extraIncomes||[]).map(item=><div className="list-row" key={item.id}><div className="row-icon green"><ArrowDownLeft size={17}/></div><div className="row-main"><b>{item.name}</b></div><strong>{money(item.amount)}</strong><button className="bare danger" title="Удалить доход" onClick={()=>updateActive(p=>({...p,extraIncomes:(p.extraIncomes||[]).filter(x=>x.id!==item.id)}))}><Trash2 size={16}/></button></div>)}</div>)}<div className="income-total"><span>Всего доходов за месяц</span><b>{money(totalIncome)}</b></div></div>
        <div className="section-title"><div><h2>Обязательные расходы</h2><p>Платежи, которые нужно оплатить в первую очередь</p></div><button className="round-add" onClick={()=>setShowAddExpense(true)}><Plus size={18}/></button></div>
        {active.fixed.length===0?<Empty icon={<Wallet/>} title="Расходов пока нет" text="Добавь аренду, коммунальные услуги, транспорт и другие обязательные платежи." action={()=>setShowAddExpense(true)}/>:<div className="panel list-panel">{active.fixed.map(e=><div className="list-row" key={e.id}><div className="row-icon orange"><ArrowUpRight size={17}/></div><div className="row-main"><b>{e.name}</b></div><strong>{money(e.amount)}</strong><button className="bare danger" onClick={()=>updateActive(p=>({...p,fixed:p.fixed.filter(x=>x.id!==e.id)}))}><Trash2 size={16}/></button></div>)}</div>}
        <div className="panel settings-panel"><NumberSetting label="Накопления" description="Сумма, которую не планируешь тратить" value={active.savings} onChange={v=>updateActive(p=>({...p,savings:v}))}/><div className="line"/><NumberSetting label="Резерв" description="Деньги на непредвиденные ситуации" value={active.reserve} onChange={v=>updateActive(p=>({...p,reserve:v}))}/></div>
        <div className="summary-box"><div><span>Остаток после распределения</span><b>{money(purchaseBudget)}</b></div><small>До выбора покупок. Если сумма отрицательная, расходы превышают доход.</small></div>
        {purchaseBudget<0&&<div className="warning"><CircleAlert size={18}/><div><b>Расходы превышают доход</b><span>Проверь обязательные платежи, накопления и резерв.</span></div></div>}
      </section>}
      {tab==='purchases'&&<section className="page"><div className="page-heading"><div><p className="eyebrow">СПИСОК ЖЕЛАНИЙ</p><h1>Мои покупки</h1></div><button className="primary small" onClick={()=>setShowAddPurchase(true)}><Plus size={16}/> Добавить</button></div>
        <div className="purchase-summary"><div><span>Доступно для покупок</span><b>{money(Math.max(0,purchaseBudget))}</b></div><div><span>Выбрано</span><b>{money(selectedTotal)}</b></div><div><span>Остаток</span><b className={remaining<0?'negative':''}>{money(remaining)}</b></div></div>
        {active.purchases.length===0?<Empty icon={<ShoppingBag/>} title="Пока нет желаний" text="Добавь товары или услуги, которые планируешь приобрести." action={()=>setShowAddPurchase(true)}/>:<div className="purchase-list">{sortedPurchases.map(p=>{const autoSelected=autoSelectImportant&&!p.bought&&(getPriority(p)==='Критический'||getPriority(p)==='Высокий');const isSelected=autoSelectImportant?autoSelected:p.selected;return <div className={`purchase-card ${isSelected?'is-selected':''} ${p.bought?'is-bought':''}`} key={p.id}>
          <button className={`select-check ${isSelected?'checked':''}`} disabled={p.bought} onClick={()=>patchPurchase(p.id,{selected:!isSelected})}>{isSelected&&<Check size={15}/>}</button>
          <div className="purchase-info"><b>{p.name}</b><span>{getPriority(p)} приоритет · {p.category || 'Категория не указана'}{p.bought?' · Куплено':''}</span></div><div className="purchase-price">{money(p.price)}<div className="row-actions">{!p.bought&&<button className="bare" title="Отметить купленным" onClick={()=>{patchPurchase(p.id,{bought:true,selected:false});notify('Покупка отмечена как совершённая')}}><Check size={16}/></button>}<button className="bare danger" title="Удалить" onClick={()=>updateActive(x=>({...x,purchases:x.purchases.filter(y=>y.id!==p.id)}))}><Trash2 size={16}/></button></div></div>
        </div>})}</div>}
        <div className="panel calculation-panel"><div><b>Важные покупки</b><span>Автоматический расчёт критических и высоких приоритетов</span></div><button className="primary full" onClick={()=>{setAutoSelectImportant(true);setShowCalculation(true);const count=active.purchases.filter(item=>!item.bought&&(getPriority(item)==='Критический'||getPriority(item)==='Высокий')).length;notify(`Выделено важных покупок: ${count}`)}}>{showCalculation?'Пересчитать и выделить важные':'Рассчитать стоимость важных покупок'}</button>{showCalculation&&<div className="calculation-result"><div><span>Стоимость важных покупок</span><b>{money(importantTotal)}</b></div><div><span>Доступный бюджет</span><b>{money(Math.max(0,purchaseBudget))}</b></div><div className={importantTotal<=Math.max(0,purchaseBudget)?'calc-ok':'calc-bad'}><span>{importantTotal<=Math.max(0,purchaseBudget)?'Останется':'Не хватает'}</span><b>{money(Math.abs(Math.max(0,purchaseBudget)-importantTotal))}</b></div><p>{importantPurchases.length?`В расчёт вошло покупок: ${importantPurchases.length}.`:'Нет покупок с критическим или высоким приоритетом.'}</p>{importantPurchases.map(p=><div className="calc-item" key={p.id}><span>{p.name} · {getPriority(p)}</span><b>{money(p.price)}</b></div>)}</div>}</div>
        {selectedTotal>purchaseBudget&&<div className="warning"><CircleAlert size={18}/><div><b>Не хватает денег</b><span>Превышение бюджета: {money(selectedTotal-purchaseBudget)}. Измени выбор.</span></div></div>}
        {active.purchases.some(p=>p.bought)&&<div className="section-title"><div><h2>Уже куплено</h2><p>Учитывается в истории расходов</p></div></div>}
      </section>}
      {tab==='analysis'&&<section className="page"><div className="page-heading"><div><p className="eyebrow">ИСТОРИЯ</p><h1>Анализ</h1></div><button className="icon-btn" onClick={exportData}><Download size={18}/></button></div>
        <div className="metric-grid"><Metric label="Получено за всё время" value={money(data.periods.reduce((s,p)=>s+p.income+(p.extraIncomes||[]).reduce((a,e)=>a+e.amount,0),0))} icon={<ArrowDownLeft size={17}/>} tone="green"/><Metric label="Периодов" value={String(data.periods.length)} icon={<CalendarDays size={17}/>} tone="blue"/></div>
        <div className="section-title"><div><h2>История зарплат</h2><p>Каждая зарплата — отдельный бюджетный период</p></div></div>
        <div className="panel history-list">{[...data.periods].reverse().map(p=><button className="history-row" key={p.id} onClick={()=>{setData(d=>({...d,activeId:p.id}));setTab('home')}}><div><b>{new Date(p.date+'T00:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}</b><span>{p.closed?'Завершён':'Текущий период'} · {p.purchases.filter(x=>x.bought).length} покупок</span></div><strong>{money(p.income+(p.extraIncomes||[]).reduce((a,e)=>a+e.amount,0))}</strong><ChevronRight size={17}/></button>)}</div>
        <div className="panel tools-panel"><h3>Данные приложения</h3><p>Данные хранятся только в этом браузере на этом устройстве. Рекомендуется периодически сохранять резервную копию.</p><button className="secondary full" onClick={exportData}><Download size={16}/> Скачать резервную копию</button><button className="danger-btn full" onClick={reset}><RotateCcw size={16}/> Сбросить все данные</button></div>
      </section>}
    </main>
    </div>
    {toast&&<div className="toast">{toast}</div>}
    {showAddIncome&&<Modal title="Дополнительный доход" onClose={()=>setShowAddIncome(false)}><p className="modal-description">Добавь поступление, которое появилось уже после получения зарплаты. Оно увеличит бюджет текущего месяца.</p><label className="field-label">Источник дохода</label><input autoFocus placeholder="Например, подработка или премия" value={extraIncomeName} onChange={e=>setExtraIncomeName(e.target.value)}/><label className="field-label">Сумма, ₽</label><input type="number" min="1" placeholder="5000" value={extraIncomeAmount} onChange={e=>setExtraIncomeAmount(e.target.value)}/><button className="primary full" onClick={addExtraIncome}>Добавить доход</button></Modal>}
    {showNewSalary&&<Modal title="Новая зарплата" onClose={()=>setShowNewSalary(false)}><p className="modal-description">Создай новый бюджетный период. Текущий период будет закрыт и сохранён в истории.</p><label className="field-label">Сумма зарплаты, ₽</label><input autoFocus type="number" min="1" placeholder="Например, 75000" value={incomeInput} onChange={e=>setIncomeInput(e.target.value)}/><button className="primary full" onClick={startSalary}>Создать период</button></Modal>}
    {showAddPurchase&&<Modal title="Новая покупка" onClose={()=>setShowAddPurchase(false)}><label className="field-label">Что хочешь купить?</label><input autoFocus placeholder="Например, наушники" value={purchaseName} onChange={e=>setPurchaseName(e.target.value)}/><label className="field-label">Стоимость, ₽</label><input type="number" min="1" placeholder="12000" value={purchasePrice} onChange={e=>setPurchasePrice(e.target.value)}/><label className="field-label">Категория</label><select value={category} onChange={e=>setCategory(e.target.value as Category)}>{['Здоровье','Работа','Транспорт','Быт','Обучение','Комфорт','Развлечения'].map(x=><option key={x}>{x}</option>)}</select><label className="field-label">Насколько это необходимо?</label><select value={necessity} onChange={e=>setNecessity(e.target.value)}><option value="0">Не обязательно</option><option value="1">Желательно</option><option value="2">Необходимо</option><option value="3">Крайне необходимо</option></select><label className="field-label">Насколько срочно?</label><select value={urgency} onChange={e=>setUrgency(e.target.value)}><option value="0">Не срочно</option><option value="1">В течение нескольких месяцев</option><option value="2">В ближайший месяц</option><option value="3">Нужно сейчас</option></select><p className="priority-hint">Приоритет приложение рассчитает автоматически по этим ответам.</p><button className="primary full" onClick={addPurchase}>Добавить в список</button></Modal>}
    {showAddExpense&&<Modal title="Обязательный расход" onClose={()=>setShowAddExpense(false)}><label className="field-label">Название расхода</label><input autoFocus placeholder="Например, аренда" value={expenseName} onChange={e=>setExpenseName(e.target.value)}/><label className="field-label">Сумма, ₽</label><input type="number" min="1" placeholder="15000" value={expenseAmount} onChange={e=>setExpenseAmount(e.target.value)}/><button className="primary full" onClick={addExpense}>Добавить расход</button></Modal>}
  </div>
}
function Metric({label,value,icon,tone}:{label:string,value:string,icon:React.ReactNode,tone:string}){return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><span>{label}</span><b>{value}</b></div>}
function PurchaseRow({p,onToggle,onDelete}:{p:Purchase,onToggle:()=>void,onDelete:()=>void}){return <div className={`purchase-row ${p.selected?'is-selected':''}`}><button className={`select-check ${p.selected?'checked':''}`} onClick={onToggle}>{p.selected&&<Check size={15}/>}</button><div className="purchase-info"><b>{p.name}</b><span>{p.category || 'Быт'} · {p.priority} приоритет</span></div><strong>{money(p.price)}</strong><button className="bare danger" onClick={onDelete}><Trash2 size={16}/></button></div>}
function NumberSetting({label,description,value,onChange}:{label:string,description:string,value:number,onChange:(v:number)=>void}){return <div className="number-setting"><div><b>{label}</b><span>{description}</span></div><div className="number-input"><input aria-label={label} type="number" min="0" value={value||''} placeholder="0" onChange={e=>onChange(Math.max(0,Number(e.target.value)||0))}/><span>₽</span></div></div>}
function Empty({icon,title,text,action}:{icon:React.ReactNode,title:string,text:string,action:()=>void}){return <div className="empty-state"><div className="empty-icon">{icon}</div><b>{title}</b><p>{text}</p><button className="secondary" onClick={action}><Plus size={16}/> Добавить</button></div>}
function Modal({title,children,onClose}:{title:string,children:React.ReactNode,onClose:()=>void}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose}><X size={19}/></button></div>{children}</div></div>}
function plural(n:number,a:string,b:string,c:string){const x=n%10,y=n%100;return y>=11&&y<=14?c:x===1?a:x>=2&&x<=4?b:c}
