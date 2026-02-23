import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  return (
    <main className="min-h-dvh bg-background flex items-center justify-center p-6">
      <SignUp />
    </main>
  )
}

