import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { curriculumAPI, internAPI, courseAPI } from '../api'

/* ── Query Keys ── */
export const curriculumKeys = {
  all: ['curriculum'],
  intern: (courseId) => ['curriculum', 'intern', courseId],
  week: (weekId) => ['curriculum', 'week', weekId],
  mentor: (courseId) => ['curriculum', 'mentor', courseId],
  modules: (courseId) => ['curriculum', 'modules', courseId],
  progress: (courseId) => ['curriculum', 'progress', courseId],
  resources: (courseId) => ['curriculum', 'resources', courseId],
  topicProgress: (topicId) => ['curriculum', 'topicProgress', topicId],
  attempts: (topicId) => ['curriculum', 'attempts', topicId],
}

export const statsKeys = {
  intern: (courseId) => ['intern', 'stats', courseId],
}

export const courseKeys = {
  my: () => ['courses', 'my'],
}

/* ── Intern Curriculum Hooks ── */

export function useInternCurriculum(courseId) {
  return useQuery({
    queryKey: curriculumKeys.intern(courseId),
    queryFn: () => curriculumAPI.get(courseId).then(r => r.data),
    enabled: !!courseId,
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useWeekDetail(weekId) {
  return useQuery({
    queryKey: curriculumKeys.week(weekId),
    queryFn: () => curriculumAPI.getWeek(weekId).then(r => r.data),
    enabled: !!weekId,
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useTopicProgress(topicId) {
  return useQuery({
    queryKey: curriculumKeys.topicProgress(topicId),
    queryFn: () => curriculumAPI.getTopicProgress(topicId).then(r => r.data),
    enabled: !!topicId,
    staleTime: 5_000,
    refetchInterval: 10_000,
  })
}

export function useQuizAttempts(topicId) {
  return useQuery({
    queryKey: curriculumKeys.attempts(topicId),
    queryFn: () => curriculumAPI.getAttempts(topicId).then(r => r.data),
    enabled: !!topicId,
    staleTime: 5_000,
  })
}

/* ── Mentor Curriculum Hooks ── */

export function useMentorCurriculum(courseId) {
  return useQuery({
    queryKey: curriculumKeys.mentor(courseId),
    queryFn: () => curriculumAPI.getMentor(courseId).then(r => r.data),
    enabled: !!courseId,
    staleTime: 10_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
}

/* ── Module Hooks ── */

export function useModules(courseId) {
  return useQuery({
    queryKey: curriculumKeys.modules(courseId),
    queryFn: () => curriculumAPI.getMentorModules(courseId).then(r => r.data),
    enabled: !!courseId,
    staleTime: 10_000,
    refetchInterval: 30_000,
  })
}

export function useCreateModule(courseId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => curriculumAPI.createModule(courseId, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.modules(courseId) }),
  })
}

export function useUpdateModule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ moduleId, ...data }) => curriculumAPI.updateModule(moduleId, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

export function useDeleteModule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (moduleId) => curriculumAPI.deleteModule(moduleId).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

/* ── Daily Task Hooks ── */

export function useCreateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ weekId, ...data }) => curriculumAPI.createTask(weekId, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

export function useUpdateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, ...data }) => curriculumAPI.updateTask(taskId, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (taskId) => curriculumAPI.deleteTask(taskId).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

export function useCreateExternalEnv() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ weekId, ...data }) => curriculumAPI.createExternalEnv(weekId, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

export function useUpdateExternalEnv() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ envId, ...data }) => curriculumAPI.updateExternalEnv(envId, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

export function useDeleteExternalEnv() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (envId) => curriculumAPI.deleteExternalEnv(envId).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
}

/* ── Stats Hooks ── */

export function useInternStats(courseId) {
  return useQuery({
    queryKey: statsKeys.intern(courseId),
    queryFn: () => internAPI.stats(courseId || undefined).then(r => r.data),
    enabled: true,
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useMyCourses() {
  return useQuery({
    queryKey: courseKeys.my(),
    queryFn: () => courseAPI.myCourse().then(r => r.data),
    staleTime: 30_000,
  })
}

/* ── Curriculum Mutations ── */

function invalidateAll(qc) {
  qc.invalidateQueries({ queryKey: curriculumKeys.all })
  qc.invalidateQueries({ queryKey: ['intern', 'stats'] })
}

export function useCreateWeek(courseId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => curriculumAPI.createWeek(courseId, data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: curriculumKeys.mentor(courseId) })
      qc.invalidateQueries({ queryKey: curriculumKeys.intern(courseId) })
      qc.invalidateQueries({ queryKey: ['intern', 'stats'] })
    },
  })
}

export function useUpdateWeek() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ weekId, ...data }) => curriculumAPI.updateWeek(weekId, data).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useDeleteWeek() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (weekId) => curriculumAPI.deleteWeek(weekId).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useCreateTopic() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ weekId, ...data }) => curriculumAPI.createTopic(weekId, data).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useUpdateTopic() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ topicId, ...data }) => curriculumAPI.updateTopic(topicId, data).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useDeleteTopic() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (topicId) => curriculumAPI.deleteTopic(topicId).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useTogglePublish() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ weekId, status }) => curriculumAPI.updateWeek(weekId, { status }).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useReorderWeeks(courseId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (weekIds) => curriculumAPI.reorderWeeks(courseId, { weekIds }).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useReorderTopics(weekId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (topicIds) => curriculumAPI.reorderTopics(weekId, { topicIds }).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

/* ── Intern Action Mutations ── */

export function useMarkComplete() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (topicId) => curriculumAPI.markComplete(topicId).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useTrackVideoProgress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ topicId, data }) => curriculumAPI.trackVideoProgress(topicId, data).then(r => r.data),
    onSuccess: (res, vars) => {
      if (res.autoCompleted) {
        qc.invalidateQueries({ queryKey: curriculumKeys.all })
        qc.invalidateQueries({ queryKey: ['intern', 'stats'] })
      }
      qc.setQueryData(curriculumKeys.topicProgress(vars.topicId), res)
    },
  })
}

export function useSubmitQuiz() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ topicId, answers }) => curriculumAPI.submitQuiz(topicId, { answers }).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}

export function useSubmitAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ topicId, data }) => curriculumAPI.submitAssignment(topicId, data).then(r => r.data),
    onSuccess: () => invalidateAll(qc),
  })
}
