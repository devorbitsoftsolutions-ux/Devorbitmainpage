import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getSocket } from '../utils/socket'
import { curriculumKeys, statsKeys, courseKeys } from './useCurriculum'

export function useEnrollmentSync() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    function handleEnrollmentSync(data) {
      if (data.type === 'enrolled') {
        queryClient.invalidateQueries({ queryKey: courseKeys.my() })
        queryClient.invalidateQueries({ queryKey: statsKeys.intern() })
        queryClient.invalidateQueries({ queryKey: curriculumKeys.all })
        toast.success(data.message || 'You have been enrolled in a new internship program.', { duration: 5000 })
      }
      if (data.type === 'intern-assigned') {
        queryClient.invalidateQueries({ queryKey: ['mentor'] })
        toast.success(data.message || 'New intern assigned to your batch.', { duration: 5000 })
      }
      if (data.type === 'status-changed') {
        queryClient.invalidateQueries({ queryKey: ['mentor'] })
      }
    }

    socket.on('enrollment-sync', handleEnrollmentSync)

    return () => {
      socket.off('enrollment-sync', handleEnrollmentSync)
    }
  }, [queryClient])
}