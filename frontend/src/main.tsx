import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Check, ChevronLeft, Circle, Medal, Sparkles, Users } from 'lucide-react'
import './style.css'

const steps = [
  { title: <>Примите робота на работу: <code>npm i -D jest ts-jest</code> и <code>"test": "jest"</code> в <code>package.json</code></>, detail: 'Установите Jest и добавьте команду запуска тестов в package.json.' },
  { title: <>Проверьте, что <code>npm test</code> работает (Jest должен запуститься)</>, detail: 'Откройте терминал VS Code, запустите npm test и убедитесь, что Jest отвечает.' },
  { title: <>Первый бланк: <code>order.ts</code> (orderTotal) + <code>order.spec.ts</code> — 1 тест с describe / it / expect → зелёный PASS</>, detail: 'Создайте функцию orderTotal и проверьте её одним простым тестом.' },
  { title: <>Испытайте робота: нарочно сломайте код ( <code>*</code> → <code>+</code> ) → откройте красный FAIL, прочитайте Expected / Received → почините</>, detail: 'На время замените умножение сложением. Посмотрите, как тест показывает ошибку, затем верните правильный код.' },
  { title: <>Поймайте ИИ: попросите у ИИ тест — проверьте, есть ли <code>expect</code> и верное ли число в эталоне</>, detail: 'Попросите ИИ написать тест и проверьте, что он сравнивает результат с правильным числом.' },
]

function App() {
  const [done, setDone] = useState<number[]>([0])
  const [expanded, setExpanded] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const toggle = (index: number) => setDone(current => current.includes(index) ? current.filter(item => item !== index) : [...current, index])
  const completed = done.length

  return <main className="lesson-shell">
    <div className="lesson-progress"><span style={{ width: `${(18 + completed / steps.length) / 21 * 100}%` }} /></div>
    <header className="lesson-topline"><span className="lesson-eyebrow"><i /> ПРАКТИКА · VS CODE</span><div className="lesson-count"><span className="lesson-medal"><Medal size={14} /> {completed} / 5</span><span>18 / 21</span></div></header>
    <h1>Возьмите Джестбота на работу в свой проект</h1>
    <section className="mentor"><div className="bot-avatar" aria-hidden="true">🤖</div><div className="mentor-content"><span className="mentor-label">Ментор</span><div className="mentor-bubble">Выполните это задание <strong>на своём компьютере</strong> — в VS Code. Проходите этапы и отмечайте их. Когда закончите, нажмите <strong>«Выполнил»</strong> — наставник наблюдает.</div></div></section>
    <div className="lesson-columns"><div className="task-column"><article className="task-card"><span className="task-tag">ЗАДАНИЕ</span><p>Откройте свой проект в VS Code и запустите Джестбота: установите его, напишите первый бланк задания, нарочно сломайте код и прочитайте красный FAIL, а в конце проверьте тест, написанный ИИ. Код сюда не копируйте — выполняйте на своём компьютере.</p></article><div className="class-pill"><Users size={15} fill="currentColor"/><strong>В классе: &nbsp;6 выполнили</strong><span>·</span><span>✏️ 2 ещё выполняют</span></div></div>
      <div className="steps-column">{steps.map((step, index) => { const checked = done.includes(index); return <div className={`step-wrap ${checked ? 'is-done' : ''}`} key={index}><button className="step-card" onClick={() => { toggle(index); setExpanded(index) }} aria-pressed={checked}><span className="step-icon">{checked ? <Check size={15} strokeWidth={3} /> : <Circle size={21} />}</span><span className="step-copy">{step.title}</span></button>{expanded === index && <p className="step-detail">{step.detail}</p>}</div> })}<button className="more-steps" onClick={() => setExpanded(expanded === null ? 0 : null)}>{completed === steps.length ? 'Все шаги выполнены!' : `Ещё шагов: ${steps.length - completed}`}</button></div>
    </div>
    <footer className="lesson-footer"><button className="back-button" onClick={() => window.history.back()}><ChevronLeft size={16} /> Назад</button><button className={`submit-button ${submitted ? 'submitted' : ''}`} disabled={completed !== steps.length || submitted} onClick={() => setSubmitted(true)}>{submitted ? <><Check size={16} /> Отправлено ментору</> : <>⏳ &nbsp;Выполнил</>}</button></footer>
    {submitted && <div className="submission-note"><Sparkles size={15} /> Отличная работа! Наставник получил отметку.</div>}
  </main>
}

createRoot(document.getElementById('root')!).render(<App />)
