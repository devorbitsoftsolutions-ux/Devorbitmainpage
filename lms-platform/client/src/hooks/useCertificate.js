import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { certificateAPI } from '../api'

export const certificateKeys = {
  my: (courseId) => ['certificate', 'my', courseId],
  verify: (certId) => ['certificate', 'verify', certId],
}

export function useMyCertificate(courseId) {
  return useQuery({
    queryKey: certificateKeys.my(courseId),
    queryFn: () => certificateAPI.getMy(courseId).then(r => r.data),
    enabled: !!courseId,
    staleTime: 10_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useVerifyCertificate(certId) {
  return useQuery({
    queryKey: certificateKeys.verify(certId),
    queryFn: () => certificateAPI.verify(certId).then(r => r.data),
    enabled: !!certId,
    staleTime: 60_000,
  })
}

export function useGrantCertificateEligibility() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (enrollmentId) => certificateAPI.grantEligibility(enrollmentId).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mentor', 'interns'] })
      qc.invalidateQueries({ queryKey: ['certificate'] })
    },
  })
}

export function useRevokeCertificateEligibility() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (enrollmentId) => certificateAPI.revokeEligibility(enrollmentId).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mentor', 'interns'] })
      qc.invalidateQueries({ queryKey: ['certificate'] })
    },
  })
}

export function useMarkCertificateIssued() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (enrollmentId) => certificateAPI.markIssued(enrollmentId).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mentor', 'interns'] })
      qc.invalidateQueries({ queryKey: ['certificate'] })
    },
  })
}

export function useDownloadCertificate() {
  return useMutation({
    mutationFn: (courseId) => certificateAPI.download(courseId).then(r => r.data),
  })
}

export function useBuyCertificate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (courseId) => certificateAPI.buy(courseId).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['certificate'] })
    },
  })
}
