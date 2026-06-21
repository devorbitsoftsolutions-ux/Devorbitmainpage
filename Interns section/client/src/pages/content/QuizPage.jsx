import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useWeekDetail, useTopicProgress, useQuizAttempts, useSubmitQuiz } from '../../hooks/useCurriculum'
import ContentLayout from '../../components/shared/ContentLayout'
import { Award, Send, Clock, RotateCcw, CheckCircle, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function QuizPage() {
  const { weekId, topicId } = useParams()
  const { data: week } = useWeekDetail(weekId)
  const { data: progress } = useTopicProgress(topicId)
  const { data: attempts = [] } = useQuizAttempts(topicId)
  const submitQuizMut = useSubmitQuiz()

  const topics = week?.topics || []
  const topic = topics.find(t => t.id === topicId)

  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState(null)
  const [view, setView] = useState('quiz')

  const questions = topic?.content?.questions || []
  const isTimed = topic?.content?.timed
  const [timeLeft, setTimeLeft] = useState(isTimed ? (topic.content.timeLimit || 15) * 60 : null)

  useEffect(() => {
    if (!isTimed || submitted || timeLeft <= 0) return
    const t = setInterval(() => setTimeLeft(p => p - 1), 1000)
    return () => clearInterval(t)
  }, [isTimed, submitted, timeLeft])

  useEffect(() => {
    if (timeLeft === 0 && !submitted) handleSubmit()
  }, [timeLeft])

  const formatTime = (s) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const handleSubmit = () => {
    const formatted = questions.map((q, i) => ({
      questionIndex: i,
      answer: answers[i],
    }))
    submitQuizMut.mutate(
      { topicId, answers: formatted },
      {
        onSuccess: (data) => {
          setResult(data)
          setSubmitted(true)
          if (!data.passed && topic.content.retakeAllowed) setView('result')
          else if (data.passed) setView('result')
        },
        onError: () => toast.error('Failed to submit quiz'),
      }
    )
  }

  const handleRetake = () => {
    setAnswers({})
    setSubmitted(false)
    setResult(null)
    setView('quiz')
    if (isTimed) setTimeLeft((topic.content.timeLimit || 15) * 60)
  }

  if (!topic) return null

  if (view === 'history') {
    return (
      <ContentLayout weekId={weekId} topicId={topicId}>
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <button onClick={() => setView('quiz')}
              className="text-xs text-brand-600 hover:text-brand-700 font-medium">Take Quiz</button>
            <span className="text-gray-300">|</span>
            <span className="text-xs text-gray-700 dark:text-gray-300 font-medium">History</span>
          </div>
          {attempts.length === 0 ? (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed p-8 text-center">
              <p className="text-sm text-gray-400">No attempts yet.</p>
            </div>
          ) : (
            attempts.map((a, i) => (
              <div key={a.id}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {a.score >= a.passingCriteria ? (
                    <CheckCircle size={20} className="text-green-500" />
                  ) : (
                    <XCircle size={20} className="text-red-500" />
                  )}
                  <div>
                    <p className="text-sm font-medium dark:text-white">Attempt {attempts.length - i}</p>
                    <p className="text-xs text-gray-400">{new Date(a.completedAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <span className={`text-sm font-bold ${a.score >= a.passingCriteria ? 'text-green-600' : 'text-red-600'}`}>
                  {a.score}/{a.totalScore}
                </span>
              </div>
            ))
          )}
        </div>
      </ContentLayout>
    )
  }

  if (submitted && result) {
    const passed = result.passed !== undefined ? result.passed : result.score >= (topic.content.passingCriteria || 0)
    return (
      <ContentLayout weekId={weekId} topicId={topicId}>
        <div className="space-y-5">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center shadow-sm">
            <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-4 ${
              passed ? 'bg-green-100 dark:bg-green-900/30 text-green-600' : 'bg-red-100 dark:bg-red-900/30 text-red-600'
            }`}>
              <Award size={36} />
            </div>
            <h2 className="text-xl font-bold dark:text-white mb-1">{passed ? 'Great Job!' : 'Try Again'}</h2>
            <p className="text-4xl font-bold text-brand-600 mb-2">{result.score}/{result.totalScore}</p>
            <p className="text-sm text-gray-500 mb-4">{passed ? 'You passed the quiz!' : 'Review the material and try again.'}</p>
            <div className="flex justify-center gap-3">
              {topic.content.retakeAllowed && (
                <button onClick={handleRetake}
                  className="flex items-center gap-2 px-5 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition-colors active:scale-95">
                  <RotateCcw size={15} /> Retake
                </button>
              )}
              <button onClick={() => setView('history')}
                className="px-5 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                View History
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {(result.answers || []).map((a, i) => (
              <div key={i} className={`p-4 rounded-xl border text-sm ${
                a.correct
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                  : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
              }`}>
                <p className="font-medium dark:text-white mb-1">Q{i + 1}: {a.correct ? '✓ Correct' : '✗ Incorrect'}</p>
                {questions[i]?.explanation && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">{questions[i].explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </ContentLayout>
    )
  }

  return (
    <ContentLayout weekId={weekId} topicId={topicId}>
      <div className="space-y-4">
        {isTimed && timeLeft !== null && (
          <div className={`sticky top-16 z-20 p-3 rounded-xl border text-sm font-medium flex items-center gap-2 ${
            timeLeft < 60
              ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'
          }`}>
            <Clock size={16} />
            Time remaining: {formatTime(timeLeft)}
          </div>
        )}

        {questions.length === 0 ? (
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed p-8 text-center">
            <p className="text-sm text-gray-400">No questions configured for this quiz.</p>
          </div>
        ) : (
          questions.map((q, i) => (
            <div key={i}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
              <p className="text-sm font-medium dark:text-white mb-3">{i + 1}. {q.question}</p>
              {q.type === 'tf' ? (
                <div className="flex gap-3">
                  {['True', 'False'].map((opt) => (
                    <button key={opt} onClick={() => setAnswers({ ...answers, [i]: opt })}
                      className={`px-4 py-2 rounded-lg text-sm border transition-all ${
                        answers[i] === opt
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-brand-300'
                      }`}>
                      {opt}
                    </button>
                  ))}
                </div>
              ) : q.options ? (
                <div className="space-y-2">
                  {q.options.map((opt, oi) => (
                    <label key={oi}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                        answers[i] === opt
                          ? 'bg-brand-50 dark:bg-brand-900/20 border-brand-300 dark:border-brand-700'
                          : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:border-brand-200'
                      }`}>
                      <input type="radio" name={`q-${i}`} checked={answers[i] === opt}
                        onChange={() => setAnswers({ ...answers, [i]: opt })} className="text-brand-600" />
                      <span className="text-sm dark:text-gray-200">{opt}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea value={answers[i] || ''}
                  onChange={(e) => setAnswers({ ...answers, [i]: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-900 dark:text-gray-200 h-20"
                  placeholder="Type your answer..." />
              )}
            </div>
          ))
        )}

        {questions.length > 0 && (
          <div className="flex justify-between items-center pt-2">
            <button onClick={() => setView('history')}
              className="text-xs text-gray-500 hover:text-brand-600 transition-colors">
              View {attempts.length} past attempt{attempts.length !== 1 ? 's' : ''}
            </button>
            <button onClick={handleSubmit}
              className="px-5 py-2.5 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition-all active:scale-95 flex items-center gap-2">
              <Send size={16} /> Submit Answers
            </button>
          </div>
        )}
      </div>
    </ContentLayout>
  )
}
