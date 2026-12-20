import { useEffect, useState } from 'react'

export interface CountdownValue {
  days: number
  hours: number
  minutes: number
  seconds: number
  time: string
  eventTime: string
}

function splitSeconds(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60

  return { days, hours, minutes, seconds }
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function useCountdown(initialSeconds: number, resetAfterSeconds?: number): CountdownValue {
  const [remainingSeconds, setRemainingSeconds] = useState(initialSeconds)

  useEffect(() => {
    let deadline = Date.now() + initialSeconds * 1_000
    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1_000))

      if (remaining === 0 && resetAfterSeconds) {
        deadline = Date.now() + resetAfterSeconds * 1_000
        setRemainingSeconds(resetAfterSeconds)
        return
      }

      setRemainingSeconds(remaining)
      if (remaining === 0) window.clearInterval(intervalId)
    }, 1_000)

    return () => window.clearInterval(intervalId)
  }, [initialSeconds, resetAfterSeconds])

  const value = splitSeconds(remainingSeconds)
  const time = `${pad(value.hours)}:${pad(value.minutes)}:${pad(value.seconds)}`

  return {
    ...value,
    time,
    eventTime: value.days > 0
      ? `${value.days}Д ${time}`
      : time,
  }
}
