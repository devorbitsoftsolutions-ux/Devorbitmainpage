import { useState } from 'react'
import { internAPI } from '../../api'
import { Star } from 'lucide-react'

export default function Feedback({ activeCourseId }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (rating === 0) return
    setSubmitting(true)
    try {
      await internAPI.submitFeedback({ ratings: { overall: rating }, comment, courseId: activeCourseId })
      setSubmitted(true)
    } catch {} finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto text-center mt-20 animate-in">
        <h2 className="text-2xl font-bold dark:text-white">Thank you!</h2>
        <p className="text-gray-500 mt-2">Your feedback helps us improve.</p>
        <div className="flex justify-center gap-1 mt-4">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star key={s} size={24} className={s <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 dark:text-gray-600'} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto mt-8 animate-in">
      <div className="bg-white dark:bg-gray-900 p-8 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
        <h2 className="text-xl font-bold mb-6 dark:text-white">Rate Experience</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-2 justify-center mb-6">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setRating(s)}
                onMouseEnter={() => setHover(s)}
                onMouseLeave={() => setHover(0)}
                className="transition-transform hover:scale-110 active:scale-95"
              >
                <Star
                  size={32}
                  className={s <= (hover || rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 dark:text-gray-600'}
                />
              </button>
            ))}
          </div>
          <textarea
            placeholder="Tell us what you liked or what could be improved..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg p-3 dark:bg-gray-800 dark:text-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
            rows={4}
          />
          <button
            type="submit"
            disabled={rating === 0 || submitting}
            className="w-full bg-brand-600 text-white font-bold py-3 rounded-lg hover:bg-brand-700 transition-colors active:scale-95 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit'}
          </button>
        </form>
      </div>
    </div>
  )
}
