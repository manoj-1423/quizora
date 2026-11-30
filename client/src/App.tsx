import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Atom,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Compass,
  Database,
  Globe2,
  GraduationCap,
  Layers3,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";

type User = { id: string; username: string; email: string; role: string };
type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  quizCount: number;
};
type QuizCard = {
  _id: string;
  title: string;
  description: string;
  category: { _id: string; name: string; slug: string; icon: string };
  difficulty: string;
  durationInMinutes: number;
  passingScore: number;
  questionCount: number;
};
type Option = { optionId: string; text: string };
type Question = {
  questionId: string;
  questionText: string;
  options: Option[];
  order: number;
};
type ActiveQuiz = {
  attemptId: string;
  expiresAt: string;
  quiz: {
    id: string;
    title: string;
    durationInMinutes: number;
    passingScore: number;
    questions: Question[];
  };
};
type Review = {
  questionId: string;
  questionText: string;
  options: Option[];
  selectedOptionId: string;
  correctOptionId: string;
  correct: boolean;
  explanation: string;
  points: number;
};
type QuizResult = {
  attemptId: string;
  quizTitle: string;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  timeTakenSeconds: number;
  correctCount: number;
  totalQuestions: number;
  review: Review[];
};
type Stats = { count: number; average: number; best: number; points: number };
type Screen =
  | "home"
  | "explore"
  | "categories"
  | "login"
  | "register"
  | "dashboard"
  | "quiz"
  | "results";

const iconMap: Record<string, typeof Code2> = {
  code: Code2,
  shield: ShieldCheck,
  atom: Atom,
  globe: Globe2,
  database: Database,
  layers: Layers3,
};
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const apiBaseUrl = configuredApiUrl || (import.meta.env.PROD ? null : "");
const request = async <T,>(
  path: string,
  options: RequestInit = {},
): Promise<T> => {
  if (apiBaseUrl === null)
    throw new Error("VITE_API_URL is not configured for this deployment.");
  const response = await fetch(`${apiBaseUrl}/api${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : `API request failed with status ${response.status}.`;
    throw new Error(message);
  }
  if (body === null) throw new Error("The API returned an invalid response.");
  return body as T;
};

function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [quizzes, setQuizzes] = useState<QuizCard[]>([]);
  const [catalogQuizzes, setCatalogQuizzes] = useState<QuizCard[]>([]);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [quizFilter, setQuizFilter] = useState("");
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [stats, setStats] = useState<Stats>({
    count: 0,
    average: 0,
    best: 0,
    points: 0,
  });
  const [recentAttempts, setRecentAttempts] = useState<
    Array<{
      _id: string;
      percentage: number;
      quiz?: { title: string; difficulty: string };
    }>
  >([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pendingQuiz, setPendingQuiz] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([
      request<{ categories: Category[] }>("/categories")
        .then((data) => setCategories(data.categories))
        .catch(() => undefined),
      request<{ quizzes: QuizCard[] }>("/quizzes?limit=24")
        .then((data) => {
          setQuizzes(data.quizzes);
          setCatalogQuizzes(data.quizzes);
        })
        .catch(() => undefined),
      request<{ user: User }>("/auth/me")
        .then((data) => setUser(data.user))
        .catch(() => undefined),
    ]);
  }, []);

  useEffect(() => {
    if (screen !== "explore" && screen !== "categories") return;
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError("");
    void Promise.all([
      request<{ categories: Category[] }>("/categories"),
      request<{ quizzes: QuizCard[] }>("/quizzes?limit=24"),
    ])
      .then(([categoryData, quizData]) => {
        if (cancelled) return;
        setCategories(categoryData.categories);
        setCatalogQuizzes(quizData.quizzes);
        if (
          screen === "explore" &&
          !quizFilter &&
          !search.trim() &&
          !difficulty
        ) {
          setQuizzes(quizData.quizzes);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCatalogError(
          error instanceof Error ? error.message : "Could not load the catalog.",
        );
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [screen, catalogRevision]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!user) return;
    void request<{ stats: Stats; recentAttempts: typeof recentAttempts }>(
      "/users/me/stats",
    )
      .then((data) => {
        setStats(data.stats);
        setRecentAttempts(data.recentAttempts);
      })
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (quizFilter) params.set("category", quizFilter);
    if (difficulty) params.set("difficulty", difficulty);
    if (search.trim()) params.set("search", search.trim());
    const suffix = params.size ? `?${params.toString()}` : "";
    void request<{ quizzes: QuizCard[] }>(`/quizzes${suffix}`)
      .then((data) => setQuizzes(data.quizzes))
      .catch(() => undefined);
  }, [quizFilter, difficulty, search, catalogRevision]);

  useEffect(() => {
    if (!activeQuiz) return;
    const tick = () => {
      const seconds = Math.max(
        0,
        Math.ceil(
          (new Date(activeQuiz.expiresAt).getTime() - Date.now()) / 1000,
        ),
      );
      setRemainingSeconds(seconds);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz]);

  const navigate = (next: Screen) => {
    if (next === "explore" || next === "categories") {
      setCatalogRevision((revision) => revision + 1);
      setCatalogLoading(true);
      setCatalogError("");
    }
    setScreen(next);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openExplore = () => {
    setQuizFilter("");
    setSearch("");
    setDifficulty("");
    navigate("explore");
  };

  const openCategories = () => {
    setQuizFilter("");
    setSearch("");
    setDifficulty("");
    navigate("categories");
  };

  const startQuiz = async (quizId: string) => {
    if (!user) {
      setPendingQuiz(quizId);
      navigate("login");
      return;
    }
    setBusy(true);
    try {
      const data = await request<ActiveQuiz>(`/quizzes/${quizId}/start`, {
        method: "POST",
      });
      setActiveQuiz(data);
      setRemainingSeconds(
        Math.max(
          0,
          Math.ceil((new Date(data.expiresAt).getTime() - Date.now()) / 1000),
        ),
      );
      setAnswers({});
      setQuestionIndex(0);
      navigate("quiz");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not start quiz.",
      );
    } finally {
      setBusy(false);
    }
  };

  const submitQuiz = async (automatic = false) => {
    if (!activeQuiz || busy) return;
    if (
      !automatic &&
      !window.confirm(
        "Submit your answers and see your results? You cannot change them afterwards.",
      )
    )
      return;
    setBusy(true);
    try {
      const data = await request<{ result: QuizResult }>(
        `/attempts/${activeQuiz.attemptId}/submit`,
        {
          method: "POST",
          body: JSON.stringify({
            answers: Object.entries(answers).map(([questionId, optionId]) => ({
              questionId,
              optionId,
            })),
          }),
        },
      );
      setResult(data.result);
      setActiveQuiz(null);
      navigate("results");
      if (data.result.percentage >= 90)
        toast.success("Excellent work! A standout score.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not submit quiz.",
      );
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (activeQuiz && remainingSeconds === 0) void submitQuiz(true);
  }, [remainingSeconds]);

  const authenticateUser = async (
    event: FormEvent<HTMLFormElement>,
    mode: "login" | "register",
  ) => {
    event.preventDefault();
    setBusy(true);
    const values = new FormData(event.currentTarget);
    const payload =
      mode === "login"
        ? {
            identity: String(values.get("identity")),
            password: String(values.get("password")),
          }
        : {
            username: String(values.get("username")),
            email: String(values.get("email")),
            password: String(values.get("password")),
          };
    if (
      mode === "register" &&
      payload.password !== String(values.get("confirmPassword"))
    ) {
      toast.error("Your passwords do not match.");
      setBusy(false);
      return;
    }
    try {
      const data = await request<{ user: User }>(
        `/auth/${mode === "login" ? "login" : "register"}`,
        { method: "POST", body: JSON.stringify(payload) },
      );
      setUser(data.user);
      toast.success(
        mode === "login"
          ? `Welcome back, ${data.user.username}.`
          : "Your account is ready.",
      );
      if (mode === "login" && pendingQuiz) {
        const selected = pendingQuiz;
        setPendingQuiz(null);
        await startQuiz(selected);
      } else navigate("dashboard");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Authentication failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not sign out.",
      );
      return;
    }
    setUser(null);
    setStats({ count: 0, average: 0, best: 0, points: 0 });
    navigate("home");
    toast.success("You are signed out.");
  };

  const Logo = () => (
    <button
      className="brand"
      onClick={() => navigate("home")}
      aria-label="Quizora home"
    >
      <span className="brand-mark">
        <Sparkles size={17} />
      </span>
      quizora<span className="brand-period">.</span>
    </button>
  );
  const Header = () => (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <nav
          className={menuOpen ? "nav-links open" : "nav-links"}
          aria-label="Main navigation"
        >
          <button onClick={() => navigate("home")}>Home</button>
          <button onClick={openExplore}>Explore</button>
          <button onClick={openCategories}>
            Categories
          </button>
          <a
            href={screen === "home" ? "#about" : undefined}
            onClick={() => screen !== "home" && navigate("home")}
          >
            About
          </a>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button theme-toggle"
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          {user ? (
            <>
              <button
                className="header-user"
                onClick={() => navigate("dashboard")}
              >
                <span className="avatar-small">
                  {user.username.slice(0, 1).toUpperCase()}
                </span>
                {user.username}
              </button>
              <button
                className="quiet-button signout"
                onClick={() => void logout()}
              >
                <LogOut size={15} />
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                className="quiet-button login-link"
                onClick={() => navigate("login")}
              >
                Log in
              </button>
              <button
                className="button button-small"
                onClick={() => navigate("register")}
              >
                Get started <ArrowRight size={15} />
              </button>
            </>
          )}
          <button
            className="icon-button mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );

  const categoryIcon = (category: Category) => {
    const Icon = iconMap[category.icon] ?? Sparkles;
    return <Icon size={20} strokeWidth={1.8} />;
  };
  const quizCards = (items: QuizCard[]) => (
    <div className="quiz-grid">
      {items.map((quiz, index) => (
        <motion.article
          className="quiz-card"
          key={quiz._id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(index * 0.06, 0.3) }}
        >
          <div className={`quiz-card-icon hue-${index % 4}`}>
            {categoryIcon(quiz.category as Category)}
          </div>
          <div className="quiz-card-top">
            <span className="eyebrow">{quiz.category?.name ?? "Featured"}</span>
            <span className={`difficulty ${quiz.difficulty.toLowerCase()}`}>
              {quiz.difficulty}
            </span>
          </div>
          <h3>{quiz.title}</h3>
          <p>{quiz.description}</p>
          <div className="quiz-meta">
            <span>
              <BookOpen size={14} />
              {quiz.questionCount} questions
            </span>
            <span>
              <Timer size={14} />
              {quiz.durationInMinutes} min
            </span>
          </div>
          <button
            className="card-link"
            disabled={busy}
            onClick={() => void startQuiz(quiz._id)}
          >
            Start quiz <ArrowRight size={15} />
          </button>
        </motion.article>
      ))}
    </div>
  );

  const Home = () => (
    <>
      <section className="hero">
        <div className="hero-halo" />
        <div className="hero-content">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <div className="hero-kicker">
              <span className="kicker-dot" />A brighter way to learn
            </div>
            <h1>
              Challenge your mind.
              <br />
              <span>Unlock your potential.</span>
            </h1>
            <p className="hero-copy">
              Discover interactive quizzes, sharpen what you know, and make
              every small win count.
            </p>
            <div className="hero-actions">
              <button
                className="button"
                onClick={() =>
                  user ? navigate("dashboard") : navigate("register")
                }
              >
                Start your journey <ArrowRight size={17} />
              </button>
              <button
                className="text-button"
                onClick={() => navigate("explore")}
              >
                Explore quizzes <ArrowDownRight size={17} />
              </button>
            </div>
            <div className="hero-proof">
              <div className="proof-avatars">
                <span>A</span>
                <span>M</span>
                <span>J</span>
                <span>
                  <Sparkles size={12} />
                </span>
              </div>
              <span>Curiosity looks good on you.</span>
            </div>
          </motion.div>
        </div>
        <motion.div
          className="hero-art"
          initial={{ opacity: 0, scale: 0.97, x: 12 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.12 }}
        >
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="floating-note note-top">
            <span className="note-icon mint">
              <Check size={15} />
            </span>
            <span>
              <b>One step closer</b>
              <small>Small wins add up</small>
            </span>
          </div>
          <div className="preview-card">
            <div className="preview-head">
              <div>
                <span className="preview-label">YOUR NEXT CHALLENGE</span>
                <h3>Think in JavaScript</h3>
              </div>
              <span className="preview-icon">
                <Code2 size={19} />
              </span>
            </div>
            <div className="preview-question">
              What does <code>map()</code> return?
            </div>
            <div className="preview-answer selected">
              <span className="answer-dot">A</span>A new transformed array
              <Check size={16} />
            </div>
            <div className="preview-answer">
              <span className="answer-dot">B</span>The original array
            </div>
            <div className="preview-foot">
              <div>
                <span>Question 2 of 8</span>
                <div className="mini-progress">
                  <i />
                </div>
              </div>
              <span className="preview-time">
                <Timer size={14} /> 04:32
              </span>
            </div>
          </div>
          <div className="floating-note note-bottom">
            <span className="note-icon violet">
              <Trophy size={15} />
            </span>
            <span>
              <b>Progress, not pressure</b>
              <small>Find your own pace</small>
            </span>
          </div>
        </motion.div>
      </section>
      <section className="trust-strip">
        <span>MAKE ROOM FOR CURIOSITY</span>
        <div>
          <span>
            <Code2 size={16} />
            Programming
          </span>
          <span>
            <ShieldCheck size={16} />
            Cybersecurity
          </span>
          <span>
            <Atom size={16} />
            Science
          </span>
          <span>
            <Globe2 size={16} />
            And more
          </span>
        </div>
      </section>
      <section className="section categories-section" id="categories">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A WORLD TO EXPLORE</span>
            <h2>
              Pick a path. <span>Follow a question.</span>
            </h2>
          </div>
          <button className="text-button" onClick={() => navigate("explore")}>
            All quizzes <ArrowRight size={15} />
          </button>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => (
            <button
              className="category-card"
              key={category._id}
              onClick={openCategories}
            >
              <span className={`category-icon hue-${index % 4}`}>
                {categoryIcon(category)}
              </span>
              <span className="category-name">{category.name}</span>
              <span className="category-description">
                {category.description}
              </span>
              <span className="category-bottom">
                <span>
                  {category.quizCount}{" "}
                  {category.quizCount === 1 ? "quiz" : "quizzes"}
                </span>
                <ArrowRight size={16} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="section featured-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">MADE FOR YOUR NEXT AHA</span>
            <h2>
              Curiosity, <span>in motion.</span>
            </h2>
          </div>
          <button className="text-button" onClick={() => navigate("explore")}>
            Browse library <ArrowRight size={15} />
          </button>
        </div>
        {quizCards(quizzes.slice(0, 3))}
      </section>
      <section className="how-section">
        <div className="how-intro">
          <span className="eyebrow">EASY TO BEGIN</span>
          <h2>
            Knowledge grows
            <br />
            one answer at a time.
          </h2>
          <p>
            Short, focused quizzes turn spare minutes into something meaningful.
          </p>
        </div>
        <div className="steps-list">
          <div className="step">
            <span>01</span>
            <div>
              <h3>Find your next question</h3>
              <p>
                Explore topics that make you curious, from code to the cosmos.
              </p>
            </div>
            <Compass />
          </div>
          <div className="step">
            <span>02</span>
            <div>
              <h3>Give it your best</h3>
              <p>Take a focused, timed quiz and trust what you know.</p>
            </div>
            <BookOpen />
          </div>
          <div className="step">
            <span>03</span>
            <div>
              <h3>See how far you came</h3>
              <p>Review every answer and keep a record of your progress.</p>
            </div>
            <Award />
          </div>
        </div>
      </section>
      <section className="feature-band" id="about">
        <div>
          <span className="eyebrow">BUILT FOR REAL LEARNING</span>
          <h2>
            Less scrolling.
            <br />
            More <span>“I get it.”</span>
          </h2>
          <p>
            Instant feedback, clear explanations, and a learning history that is
            actually yours.
          </p>
        </div>
        <div className="feature-list">
          <div>
            <span>
              <Timer />
            </span>
            <div>
              <b>Focused by design</b>
              <small>Short sessions that respect your time.</small>
            </div>
          </div>
          <div>
            <span>
              <ShieldCheck />
            </span>
            <div>
              <b>Learn from every answer</b>
              <small>Useful explanations, right when you need them.</small>
            </div>
          </div>
          <div>
            <span>
              <Layers3 />
            </span>
            <div>
              <b>Your progress, in one place</b>
              <small>A real record of every completed quiz.</small>
            </div>
          </div>
        </div>
      </section>
      <section className="cta-section">
        <div className="cta-orb" />
        <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
        <h2>
          Make today a little
          <br />
          <span>more interesting.</span>
        </h2>
        <button
          className="button button-light"
          onClick={() => (user ? navigate("explore") : navigate("register"))}
        >
          Find your first quiz <ArrowRight size={16} />
        </button>
      </section>
      <Footer />
    </>
  );

  const Footer = () => (
    <footer className="footer">
      <div className="footer-main">
        <div>
          <Logo />
          <p>
            Good questions make
            <br />
            great starting points.
          </p>
        </div>
        <div className="footer-links">
          <span>EXPLORE</span>
          <button onClick={() => navigate("explore")}>All quizzes</button>
        </div>
        <div className="footer-links">
          <span>YOUR SPACE</span>
          <button onClick={() => navigate(user ? "dashboard" : "login")}>
            Dashboard
          </button>
          <button onClick={() => navigate("register")}>Create account</button>
        </div>
        <div className="footer-note">
          A little more curious,
          <br />
          every single day. <Sparkles size={15} />
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Quizora</span>
        <span>Made for curious minds.</span>
      </div>
    </footer>
  );

  const Explore = () => (
    <main className="page-shell">
      <div className="page-intro">
        <span className="eyebrow">YOUR NEXT LITTLE CHALLENGE</span>
        <h1>
          Explore <span>the library.</span>
        </h1>
        <p>Choose a topic, follow your curiosity, and see what sticks.</p>
      </div>
      <div className="explore-toolbar">
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Search quizzes"
            placeholder="Search quizzes"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="select-wrap">
          <select
            aria-label="Filter by category"
            value={quizFilter}
            onChange={(event) => setQuizFilter(event.target.value)}
          >
            <option value="">All topics</option>
            {categories.map((category) => (
              <option value={category._id} key={category._id}>
                {category.name}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        <label className="select-wrap">
          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
          >
            <option value="">All levels</option>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      {catalogError ? (
        <div className="empty-state">
          <span>
            <BookOpen size={21} />
          </span>
          <h3>Quizzes could not load</h3>
          <p>{catalogError}</p>
          <button className="button" onClick={openExplore}>
            Try again
          </button>
        </div>
      ) : catalogLoading && !quizzes.length ? (
        <div className="empty-state">
          <span>
            <BookOpen size={21} />
          </span>
          <h3>Loading quizzes</h3>
          <p>Fetching the quiz library.</p>
        </div>
      ) : quizzes.length ? (
        quizCards(quizzes)
      ) : (
        <div className="empty-state">
          <span>
            <Search size={21} />
          </span>
          <h3>No quizzes found</h3>
          <p>Try another topic or adjust your filters.</p>
        </div>
      )}
    </main>
  );

  const Categories = () => (
    <main className="page-shell courses-shell">
      <div className="page-intro">
        <span className="eyebrow">BROWSE BY COURSE</span>
        <h1>
          Courses <span>&amp; quizzes.</span>
        </h1>
        <p>Choose a subject to see the quizzes available in that course.</p>
      </div>
      {catalogError ? (
        <div className="empty-state">
          <span>
            <BookOpen size={21} />
          </span>
          <h3>Courses could not load</h3>
          <p>{catalogError}</p>
          <button className="button" onClick={openCategories}>
            Try again
          </button>
        </div>
      ) : catalogLoading && !catalogQuizzes.length ? (
        <div className="empty-state">
          <span>
            <BookOpen size={21} />
          </span>
          <h3>Loading courses</h3>
          <p>Fetching courses and their quizzes.</p>
        </div>
      ) : categories.length ? (
        categories.map((category, index) => {
          const courseQuizzes = catalogQuizzes.filter(
            (quiz) => quiz.category?._id === category._id,
          );
          return (
            <section className="course-section" key={category._id}>
              <div className="course-heading">
                <div className="course-heading-main">
                  <span className={`category-icon hue-${index % 4}`}>
                    {categoryIcon(category)}
                  </span>
                  <div>
                    <span className="eyebrow">COURSE</span>
                    <h2>{category.name}</h2>
                    <p>{category.description}</p>
                  </div>
                </div>
                <span className="course-count">
                  {courseQuizzes.length} {courseQuizzes.length === 1 ? "quiz" : "quizzes"}
                </span>
              </div>
              {courseQuizzes.length ? (
                quizCards(courseQuizzes)
              ) : (
                <div className="course-empty">
                  <BookOpen size={17} />
                  <span>No published quizzes in this course yet.</span>
                </div>
              )}
            </section>
          );
        })
      ) : (
        <div className="empty-state">
          <span><BookOpen size={21} /></span>
          <h3>Courses are on their way</h3>
          <p>Check back soon for new subjects and quizzes.</p>
        </div>
      )}
    </main>
  );

  const Auth = ({ mode }: { mode: "login" | "register" }) => (
    <main className="auth-wrap">
      <div className="auth-aside">
        <Logo />
        <div className="auth-aside-copy">
          <span className="eyebrow">A SMALL STEP, A BIG IDEA</span>
          <h2>
            {mode === "login"
              ? "Good to have you back."
              : "Curiosity looks good on you."}
          </h2>
          <p>
            {mode === "login"
              ? "Your next little win is waiting."
              : "Make a little room for what you might learn."}
          </p>
          <div className="auth-decoration">
            <Sparkles size={30} />
            <span>Stay curious.</span>
          </div>
        </div>
        <span className="auth-aside-foot">QUIZORA · LEARN AT YOUR PACE</span>
      </div>
      <div className="auth-main">
        <button className="back-link" onClick={() => navigate("home")}>
          <ArrowLeft size={15} /> Back to home
        </button>
        <form
          className="auth-form"
          onSubmit={(event) => void authenticateUser(event, mode)}
        >
          <span className="eyebrow">
            {mode === "login" ? "WELCOME BACK" : "START SOMETHING GOOD"}
          </span>
          <h1>{mode === "login" ? "Sign in" : "Create your account"}</h1>
          <p>
            {mode === "login"
              ? "Pick up where your curiosity left off."
              : "A few details and you are on your way."}
          </p>
          {mode === "register" && (
            <label>
              Your username
              <input
                name="username"
                minLength={3}
                maxLength={24}
                autoComplete="username"
                placeholder="e.g. alexlearns"
                required
              />
            </label>
          )}
          {mode === "login" ? (
            <label>
              Email or username
              <input
                name="identity"
                autoComplete="username"
                placeholder="you@example.com"
                required
              />
            </label>
          ) : (
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </label>
          )}
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={mode === "register" ? 8 : 1}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder={
                mode === "register" ? "At least 8 characters" : "Your password"
              }
              required
            />
          </label>
          {mode === "register" && (
            <label>
              Confirm password
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Type it once more"
                required
              />
            </label>
          )}
          <button className="button auth-submit" disabled={busy}>
            {busy
              ? "One moment…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}{" "}
            <ArrowRight size={16} />
          </button>
          <div className="auth-switch">
            {mode === "login" ? (
              <>
                New around here?{" "}
                <button type="button" onClick={() => navigate("register")}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => navigate("login")}>
                  Sign in
                </button>
              </>
            )}
          </div>
          <div className="auth-security">
            <LockKeyhole size={14} /> Your account is protected with encrypted
            credentials.
          </div>
        </form>
      </div>
    </main>
  );

  const Dashboard = () => (
    <main className="page-shell dashboard-shell">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow">YOUR LEARNING SPACE</span>
          <h1>
            Welcome back, <span>{user?.username}.</span>
          </h1>
          <p>
            A little progress is still progress. What feels interesting today?
          </p>
        </div>
        <button className="button" onClick={() => navigate("explore")}>
          Find a quiz <ArrowRight size={16} />
        </button>
      </div>
      <div className="stats-grid">
        <Stat
          icon={<BookOpen />}
          label="Quizzes completed"
          value={stats.count}
        />
        <Stat
          icon={<Award />}
          label="Average score"
          value={`${Math.round(stats.average ?? 0)}%`}
        />
        <Stat
          icon={<Trophy />}
          label="Personal best"
          value={`${stats.best ?? 0}%`}
        />
        <Stat
          icon={<Sparkles />}
          label="Points earned"
          value={stats.points ?? 0}
        />
      </div>
      <div className="dashboard-section-title">
        <div>
          <span className="eyebrow">YOUR RECENT WINS</span>
          <h2>Keep your momentum.</h2>
        </div>
        <button className="text-button" onClick={() => navigate("explore")}>
          Browse quizzes <ArrowRight size={15} />
        </button>
      </div>
      {recentAttempts.length ? (
        <div className="history-list">
          {recentAttempts.map((attempt) => (
            <div className="history-row" key={attempt._id}>
              <span className="history-mark">
                <Check size={16} />
              </span>
              <div>
                <b>{attempt.quiz?.title ?? "Completed quiz"}</b>
                <small>{attempt.quiz?.difficulty ?? "Quiz"} · Completed</small>
              </div>
              <span className="history-score">
                {Math.round(attempt.percentage)}%
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state compact">
          <span>
            <GraduationCap size={22} />
          </span>
          <h3>Your story starts with one quiz.</h3>
          <p>Take your first challenge and your progress will show up here.</p>
          <button className="text-button" onClick={() => navigate("explore")}>
            Explore quizzes <ArrowRight size={15} />
          </button>
        </div>
      )}
      <div className="dashboard-section-title recommended-title">
        <div>
          <span className="eyebrow">A GOOD PLACE TO START</span>
          <h2>Picked for your curiosity.</h2>
        </div>
      </div>
      {quizCards(quizzes.slice(0, 3))}
    </main>
  );

  const Quiz = () => {
    if (!activeQuiz)
      return (
        <main className="empty-state">
          <h2>No active quiz</h2>
          <button className="button" onClick={() => navigate("explore")}>
            Explore quizzes
          </button>
        </main>
      );
    const question = activeQuiz.quiz.questions[questionIndex];
    const formatTime = `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`;
    return (
      <main className="quiz-stage">
        <div className="quiz-topbar">
          <button className="back-link" onClick={() => navigate("dashboard")}>
            <ArrowLeft size={15} /> Leave quiz
          </button>
          <span className="quiz-title-top">{activeQuiz.quiz.title}</span>
          <span
            className={`timer-pill ${remainingSeconds < 60 ? "timer-warning" : ""}`}
          >
            <Timer size={16} />
            {formatTime}
          </span>
        </div>
        <div className="quiz-progress-copy">
          <span>
            QUESTION {String(questionIndex + 1).padStart(2, "0")}{" "}
            <i>/ {String(activeQuiz.quiz.questions.length).padStart(2, "0")}</i>
          </span>
          <span>{Object.keys(answers).length} answered</span>
        </div>
        <div className="quiz-progress">
          <i
            style={{
              width: `${((questionIndex + 1) / activeQuiz.quiz.questions.length) * 100}%`,
            }}
          />
        </div>
        <AnimatePresence mode="wait">
          <motion.section
            key={question.questionId}
            className="question-panel"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
          >
            <span className="eyebrow">TAKE YOUR TIME</span>
            <h1>{question.questionText}</h1>
            <div className="answer-list">
              {question.options.map((option, index) => (
                <button
                  className={`quiz-option ${answers[question.questionId] === option.optionId ? "chosen" : ""}`}
                  key={option.optionId}
                  onClick={() => {
                    const updatedAnswers = {
                      ...answers,
                      [question.questionId]: option.optionId,
                    };
                    setAnswers(updatedAnswers);
                    void request(`/attempts/${activeQuiz.attemptId}/answers`, {
                      method: "PATCH",
                      body: JSON.stringify({
                        answers: Object.entries(updatedAnswers).map(
                          ([questionId, optionId]) => ({
                            questionId,
                            optionId,
                          }),
                        ),
                      }),
                    }).catch((error) =>
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "Could not save your answer.",
                      ),
                    );
                  }}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>{option.text}</span>
                  {answers[question.questionId] === option.optionId && (
                    <Check size={17} />
                  )}
                </button>
              ))}
            </div>
          </motion.section>
        </AnimatePresence>
        <div className="quiz-controls">
          <button
            className="quiet-button"
            disabled={questionIndex === 0}
            onClick={() => setQuestionIndex(questionIndex - 1)}
          >
            <ArrowLeft size={16} /> Previous
          </button>
          {questionIndex < activeQuiz.quiz.questions.length - 1 ? (
            <button
              className="button"
              onClick={() => setQuestionIndex(questionIndex + 1)}
            >
              Next question <ArrowRight size={16} />
            </button>
          ) : (
            <button
              className="button"
              disabled={busy}
              onClick={() => void submitQuiz()}
            >
              {busy ? "Submitting…" : "Finish quiz"} <Check size={16} />
            </button>
          )}
        </div>
        {activeQuiz.quiz.questions.length > 1 && (
          <div className="question-dots" aria-label="Question navigation">
            {activeQuiz.quiz.questions.map((item, index) => (
              <button
                key={item.questionId}
                className={`${index === questionIndex ? "current" : ""} ${answers[item.questionId] ? "answered" : ""}`}
                onClick={() => setQuestionIndex(index)}
                aria-label={`Go to question ${index + 1}`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        )}
      </main>
    );
  };

  const Results = () =>
    result ? (
      <main className="results-shell">
        <div className="result-heading">
          <span className="eyebrow">QUIZ COMPLETE</span>
          <span className="result-seal">
            {result.passed ? <Trophy size={25} /> : <Sparkles size={25} />}
          </span>
          <h1>
            {result.percentage >= 90
              ? "Look at you go."
              : result.passed
                ? "That is progress."
                : "Every answer teaches."}
          </h1>
          <p>
            {result.quizTitle} ·{" "}
            {result.passed ? "You passed" : "Keep practicing"}
          </p>
          <div
            className="score-ring"
            style={
              { "--score": `${result.percentage}%` } as React.CSSProperties
            }
          >
            <div>
              <strong>
                {result.percentage}
                <small>%</small>
              </strong>
              <span>YOUR SCORE</span>
            </div>
          </div>
        </div>
        <div className="result-metrics">
          <div>
            <span>Correct answers</span>
            <b>
              {result.correctCount}
              <small> / {result.totalQuestions}</small>
            </b>
          </div>
          <div>
            <span>Points earned</span>
            <b>
              {result.score}
              <small> / {result.totalPoints}</small>
            </b>
          </div>
          <div>
            <span>Time taken</span>
            <b>
              {Math.floor(result.timeTakenSeconds / 60)}
              <small>m {result.timeTakenSeconds % 60}s</small>
            </b>
          </div>
        </div>
        <div className="review-section">
          <div>
            <span className="eyebrow">ANSWER REVIEW</span>
            <h2>See what you learned.</h2>
          </div>
          {result.review.map((item, index) => (
            <article className="review-item" key={item.questionId}>
              <div className="review-question-head">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <b>{item.questionText}</b>
                <span
                  className={`review-status ${item.correct ? "correct" : "incorrect"}`}
                >
                  {item.correct ? "Correct" : "Review"}
                </span>
              </div>
              <div className="review-answers">
                {item.options.map((option) => (
                  <div
                    className={`review-answer ${option.optionId === item.correctOptionId ? "is-correct" : option.optionId === item.selectedOptionId ? "is-wrong" : ""}`}
                    key={option.optionId}
                  >
                    <span>{option.text}</span>
                    {option.optionId === item.correctOptionId && (
                      <Check size={15} />
                    )}
                    {option.optionId === item.selectedOptionId &&
                      option.optionId !== item.correctOptionId && (
                        <X size={15} />
                      )}
                  </div>
                ))}
              </div>
              {item.explanation && (
                <p className="explanation">
                  <Sparkles size={14} />
                  {item.explanation}
                </p>
              )}
            </article>
          ))}
        </div>
        <div className="result-actions">
          <button className="button" onClick={() => navigate("explore")}>
            Explore more quizzes <ArrowRight size={16} />
          </button>
          <button className="text-button" onClick={() => navigate("dashboard")}>
            Back to dashboard
          </button>
        </div>
      </main>
    ) : (
      <main className="empty-state">
        <h2>Results are not available.</h2>
        <button className="button" onClick={() => navigate("explore")}>
          Explore quizzes
        </button>
      </main>
    );

  const views: Record<Screen, () => ReactNode> = {
    home: Home,
    explore: Explore,
    categories: Categories,
    login: () => Auth({ mode: "login" }),
    register: () => Auth({ mode: "register" }),
    dashboard: Dashboard,
    quiz: Quiz,
    results: Results,
  };
  return (
    <div className="app-frame">
      <Header />
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          className="screen"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.22 }}
        >
          {views[screen]()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="stat-card">
      <span className="stat-icon">{icon}</span>
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default App;
