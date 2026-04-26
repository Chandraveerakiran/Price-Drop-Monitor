import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number, currency: string = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price)
}

export function relativeTime(dateString: string) {
  const date = new Date(dateString)
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
  const daysDifference = Math.round(
    (date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  )

  if (Math.abs(daysDifference) > 0) {
    return rtf.format(daysDifference, "day")
  }

  const hoursDifference = Math.round(
    (date.getTime() - new Date().getTime()) / (1000 * 60 * 60)
  )

  if (Math.abs(hoursDifference) > 0) {
    return rtf.format(hoursDifference, "hour")
  }

  const minutesDifference = Math.round(
    (date.getTime() - new Date().getTime()) / (1000 * 60)
  )

  if (Math.abs(minutesDifference) > 0) {
    return rtf.format(minutesDifference, "minute")
  }

  return "just now"
}
