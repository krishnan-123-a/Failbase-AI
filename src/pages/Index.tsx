import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, BarChart3, Brain, Search, Shield, Users } from "lucide-react";

const features = [
  {
    icon: AlertTriangle,
    title: "Failure Logging",
    description: "Rich structured forms for bugs, deployment issues, and performance problems.",
  },
  {
    icon: Brain,
    title: "AI Analysis",
    description: "Auto-generated prevention checklists, root cause tags, and impact scores.",
  },
  {
    icon: Search,
    title: "Smart Search",
    description: "Full-text search with filters by category, severity, and date.",
  },
  {
    icon: BarChart3,
    title: "Team Analytics",
    description: "Track failure patterns, resolution trends, and vulnerable modules.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Upvote, comment, and share knowledge across your team.",
  },
  {
    icon: Shield,
    title: "Prevention First",
    description: "Turn every failure into actionable prevention steps for the future.",
  },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
        <div className="container relative py-20 md:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm">
              <AlertTriangle className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">Failure Knowledge Base for Dev Teams</span>
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              Turn <span className="text-gradient">Failures</span> into
              <br />
              Organizational <span className="text-gradient">Knowledge</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
              Log bugs, analyze root causes with AI, and build a searchable knowledge base
              that prevents the same failures from happening again.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Link to="/auth">
                <Button size="lg" className="glow-primary">
                  Get Started Free
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="container py-20">
        <div className="mx-auto max-w-2xl text-center mb-12">
          <h2 className="text-3xl font-bold">Everything you need to learn from failures</h2>
          <p className="mt-3 text-muted-foreground">
            Built for student teams, freelancers, and startup engineering squads.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="hover:border-primary/30 transition-colors">
              <CardContent className="pt-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-20">
        <Card className="gradient-primary p-8 md:p-12 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-4">
            Stop repeating the same mistakes
          </h2>
          <p className="text-primary-foreground/80 mb-6 max-w-lg mx-auto">
            Join teams already using FailBase AI to build a culture of learning from failures.
          </p>
          <Link to="/auth">
            <Button size="lg" variant="secondary">
              Start Logging Failures
            </Button>
          </Link>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-primary" />
            <span className="font-semibold">FailBase AI</span>
          </div>
          <p>© 2026 FailBase AI. Learn from every failure.</p>
        </div>
      </footer>
    </div>
  );
}
