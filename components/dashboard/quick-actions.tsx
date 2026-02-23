import Link from "next/link"
import { MessageSquare, Mic, Headphones, QrCode, ArrowRight } from "lucide-react"

const actions = [
  {
    label: "Start Biographer",
    description: "Begin a new story session",
    icon: MessageSquare,
    color: "text-primary",
    bgColor: "bg-primary/10",
    borderHover: "hover:border-primary/40",
    href: "/create/biographer",
  },
  {
    label: "Record Dedication",
    description: "Add a personal voice message",
    icon: Mic,
    color: "text-[hsl(340,80%,65%)]",
    bgColor: "bg-[hsl(340,80%,50%,0.1)]",
    borderHover: "hover:border-[hsl(340,80%,50%,0.4)]",
    href: "/dashboard/dedication",
  },
  {
    label: "Open Studio",
    description: "Edit lyrics & preview your song",
    icon: Headphones,
    color: "text-[hsl(200,80%,65%)]",
    bgColor: "bg-[hsl(200,80%,55%,0.1)]",
    borderHover: "hover:border-[hsl(200,80%,55%,0.4)]",
    href: "/create/studio/latest",
  },
  {
    label: "Generate QR",
    description: "Create a scannable gift code",
    icon: QrCode,
    color: "text-[hsl(40,90%,60%)]",
    bgColor: "bg-[hsl(40,90%,50%,0.1)]",
    borderHover: "hover:border-[hsl(40,90%,50%,0.4)]",
    href: "/dashboard/qr-codes",
  },
]

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {actions.map((action) => (
        <Link
          key={action.label}
          href={action.href}
          className={`relative flex flex-col gap-4 rounded-xl border border-border bg-card p-5 text-left transition-all cursor-pointer group ${action.borderHover} hover:bg-secondary/40`}
        >
          <div className={`flex items-center justify-center size-12 rounded-xl ${action.bgColor} transition-transform group-hover:scale-110`}>
            <action.icon className={`size-5.5 ${action.color}`} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-card-foreground">{action.label}</p>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{action.description}</p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground/40 absolute top-5 right-5 transition-all group-hover:text-card-foreground group-hover:translate-x-0.5" />
        </Link>
      ))}
    </div>
  )
}
