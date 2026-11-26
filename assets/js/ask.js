/* ==========================================================================
   Ask my résumé.
   Intent check → spelling fix → known-tech check → BM25 over résumé chunks
   → extractive answer with citations. Runs instantly in the browser, no
   model download. If the facts aren't there it says so instead of guessing.
   ========================================================================== */
(() => {
  const root = document.getElementById('ask');
  if (!root) return;
  const EMAIL = 'aniketsinghkumar11@gmail.com';

  /* ---------- corpus: every fact comes from the résumé or LinkedIn ---------- */
  const DOCS = [
    { id: 'profile', src: 'résumé · header', k: 'who about introduce summary background ai engineer',
      a: 'Aniket Kumar is an AI engineer from New Delhi who builds RAG pipelines, LangGraph agents and the Python backends behind them. He holds a B.Tech in Computer Engineering from Delhi Technological University (2022–2026).' },
    { id: 'available', src: 'portfolio · status', k: 'hire hiring available availability open job role roles looking full time join opportunity recruit notice',
      a: `Yes. Aniket is actively looking for full-time AI engineering roles (RAG, agents, LLM platforms, or the backend underneath them), on-site or hybrid. The fastest way to reach him is ${EMAIL}.` },
    { id: 'contact', src: 'résumé · header', k: 'contact email reach linkedin github phone mail',
      a: `Email ${EMAIL}. He is also on LinkedIn (in/aniket-k-13287a256) and GitHub (AniketOP).` },
    { id: 'amdocs-agents', src: 'experience · Amdocs', k: 'amdocs agent agents agentic langgraph azure openai autonomous compliance production enterprise linux servers llm shipped',
      a: 'At Amdocs (Feb–Jun 2026) he built autonomous compliance verification workflows with Python, LangGraph and Azure OpenAI, deploying AI agents that audit system configurations across 15+ enterprise Linux servers.' },
    { id: 'amdocs-impact', src: 'experience · Amdocs', k: 'amdocs impact result audit time reduce faster 85 hours minutes security manual automation achievement',
      a: 'Those LLM-assisted checks cut the manual security compliance audit cycle by 85%, from 4 hours to 35 minutes.' },
    { id: 'amdocs-devops', src: 'experience · Amdocs', k: 'amdocs docker container microservices jenkins ci cd pipeline release devops deploy',
      a: 'He also containerized 10+ backend microservices with Docker on Linux and maintained Jenkins CI/CD pipelines, speeding up release cycles by 30%.' },
    { id: 'amdocs-java', src: 'experience · Amdocs', k: 'amdocs java spring boot springboot backend services rest api enterprise automation n8n langchain',
      a: 'He also engineered backend services in Java and Spring Boot for infrastructure automation, and exposed the agentic compliance systems (Python, LangChain, n8n) through secure REST APIs.' },
    { id: 'amdocs-prod', src: 'experience · Amdocs', k: 'amdocs kubernetes k8s ansible mcloud deploy deployment production restricted security proxy infrastructure provisioning pune onsite',
      a: 'At Amdocs (on-site in Pune) he took applications from local development into a tightly restricted production environment, and automated provisioning across Linux with Kubernetes, Ansible and mCloud.' },
    { id: 'vog-rag', src: 'experience · Vogueish', k: 'vogueish rag retrieval augmented generation langchain gemini vector semantic prompt template users production shipped llm chatbot nlp conversational',
      a: 'At Vogueish (May–Jul 2025) he designed and deployed production RAG with LangChain and the Gemini API: semantic vector retrieval and context-aware prompt templates for 5,000+ active users.' },
    { id: 'vog-latency', src: 'experience · Vogueish', k: 'vogueish latency performance fast speed optimize cache caching vector database 35 200ms',
      a: 'He optimized the vector retrieval pipeline and added query caching, cutting API response latency by 35% to under 200 ms.' },
    { id: 'vog-api', src: 'experience · Vogueish', k: 'vogueish api apis rest async python backend pipeline requests uptime scale tdd test',
      a: 'He built asynchronous Python REST APIs and data pipelines serving 40,000+ requests a day at 99.9% uptime, with unit test suites written test-first (TDD).' },
    { id: 'meetai', src: 'project · MeetAI', k: 'meetai meeting video call transcription transcript summary summarization whisper groq openai agent agents chat search question answer speech stream sdk nextjs next react inngest event driven realtime project better auth polar subscription github code',
      a: 'MeetAI, built when online classes got hard to follow, is a video meeting platform on the Stream Video and Chat SDKs where custom AI agents join the call. Meetings are transcribed (Whisper-large-v3 on Groq) and summarized by OpenAI models in Inngest background jobs, and you can search transcripts or ask questions about a meeting afterwards. Stack: Next.js 15, React 19, Better Auth, Polar. Code: github.com/AniketOP/MeetAI-The-Intelligent-Meeting-Platform.' },
    { id: 'wh-arch', src: 'project · WebhookRelay', k: 'webhook webhookrelay relay distributed system kafka postgresql java spring event dispatch async throughput queue streaming project design race condition lock skip locked concurrency github code',
      a: 'WebhookRelay, his distributed webhook delivery platform (Java 21, Spring Boot, Kafka, PostgreSQL, React, Docker), is benchmarked at 1,200+ deliveries per second. Retry pollers use SELECT … FOR UPDATE SKIP LOCKED, so scaled-out nodes never deliver the same webhook twice. Code: github.com/AniketOP/Webhook-Relay.' },
    { id: 'wh-resil', src: 'project · WebhookRelay', k: 'webhook reliability resilience resilience4j circuit breaker retry backoff exponential dead letter queue dlq replay failure fault tolerance',
      a: 'Failed deliveries back off exponentially (30·2ⁿ seconds), per-subscriber Resilience4j circuit breakers isolate bad endpoints, and after five failures a delivery moves to a dead-letter queue for manual replay, giving 99.95% delivery reliability.' },
    { id: 'wh-sec', src: 'project · WebhookRelay', k: 'webhook security hmac sha256 signature signing ssrf idempotency key idempotent prometheus observability dashboard',
      a: 'Payloads are signed with HMAC-SHA256 per subscriber, every delivery carries an Idempotency-Key, subscriber URLs are validated against SSRF, and a React console plus Prometheus metrics show deliveries, retries and the dead-letter queue.' },
    { id: 'wh-test', src: 'project · WebhookRelay', k: 'testcontainers integration test testing junit mockito contract end',
      a: 'Integration tests run on Testcontainers against a real PostgreSQL 16 instance, alongside JUnit and Mockito unit tests for backoff and dead-letter transitions.' },
    { id: 'saas', src: 'project · Multi-tenant billing', k: 'saas multi tenant billing housing society invoice payment full stack react frontend rbac role access isolation security jwt java spring couchbase kafka project github code',
      a: 'His multi-tenant billing platform (Java 21, Spring Boot, Couchbase, Kafka, React) serves many housing societies from one backend. Tenant isolation is enforced in three layers: JWT claims, a request guard that returns 403 on a tenant mismatch, and per-record ownership checks. Code: github.com/AniketOP/Multi-Tenant-Billing-Platform.' },
    { id: 'saas-perf', src: 'project · Multi-tenant billing', k: 'saas billing invoice late fee payment schedule kafka k6 load test benchmark p95 performance tests',
      a: 'Invoices generate on each society’s billing day through Kafka, carry balances forward, add late fees and move from pending to partial to paid. It has 100 automated tests, and k6 load tests held p95 under 850 ms.' },
    { id: 'sk-genai', src: 'skills · GenAI', k: 'skills genai generative ai llm rag prompt engineering embeddings vector database langchain langgraph azure openai evaluation',
      a: 'GenAI skills: RAG, prompt engineering, vector embeddings and vector databases, LangChain, LangGraph, Azure OpenAI, LLM integration and model evaluation.' },
    { id: 'sk-lang', src: 'skills · Languages', k: 'skills language languages python java sql javascript typescript bash programming code',
      a: 'Languages: Python, Java (17/21), SQL, JavaScript (ES6+), TypeScript and Bash.' },
    { id: 'sk-backend', src: 'skills · Backend', k: 'skills backend fastapi rest api microservices async node nodejs web framework',
      a: 'Backend: REST API design, FastAPI, microservices, asynchronous programming and Node.js.' },
    { id: 'sk-data', src: 'skills · Data', k: 'skills database databases postgresql postgres sql indexing query optimization couchbase nosql redis cache',
      a: 'Data systems: PostgreSQL, relational indexing, SQL query optimization, Couchbase (NoSQL) and Redis caching.' },
    { id: 'sk-devops', src: 'skills · DevOps', k: 'skills devops git github docker linux cli jenkins postman tools infrastructure',
      a: 'DevOps: Git, GitHub, Docker, Linux CLI, Jenkins CI/CD and Postman.' },
    { id: 'sk-practice', src: 'skills · Practice', k: 'tdd testing unit integration agile scrum code review practices process team',
      a: 'Practices: test-driven development, unit and integration testing, Agile/Scrum and code review.' },
    { id: 'edu', src: 'education · DTU', k: 'education degree college university dtu delhi technological btech computer engineering cgpa gpa graduate study studied',
      a: 'He studied Computer Engineering at Delhi Technological University (B.Tech, 2022–2026) with a 7.00 CGPA.' },
    { id: 'school', src: 'education · School', k: 'school 12th 10th cbse green fields marks percentage',
      a: 'Before DTU: Green Fields School, New Delhi. 79.4% in Class XII (2022) and 84.8% in Class X (2020).' },
    { id: 'mentor', src: 'achievements · Mentorship', k: 'mentor mentorship leadership lead teaching workshop students desh ke mentor volunteer communication',
      a: 'He mentored 35+ high school students in the Delhi Government’s Desh Ke Mentor programme and ran 20+ workshops on STEM careers and software engineering.' },
    { id: 'dsa', src: 'achievements · DSA', k: 'leetcode geeksforgeeks dsa algorithms data structures problem solving competitive coding',
      a: 'He has solved 350+ data structure and algorithm problems on LeetCode and GeeksforGeeks, mostly in Python.' },
    { id: 'interests', src: 'LinkedIn · About', k: 'interest interests passion computer vision deep learning motivation philosophy why approach believe pain points',
      a: 'He believes the best solutions come from personal pain points. His focus is where scalable web architecture meets applied AI, and he is exploring computer vision and deep learning.' },
    { id: 'location', src: 'LinkedIn · Open to work', k: 'location where based relocate relocation remote hybrid onsite office city delhi',
      a: 'He is based in Delhi, India and is open to on-site and hybrid roles.' },
  ];
  const byId = Object.fromEntries(DOCS.map((d) => [d.id, d]));

  /* ---------- tech that is NOT on the résumé, with the honest closest match ---------- */
  const NOT_LISTED = [
    [['django', 'flask', 'pyramid'], 'sk-backend', 'For Python web backends he has used FastAPI with async Python, which is the closest match.'],
    [['express', 'nestjs'], 'sk-backend', 'On Node he lists Node.js; his main API framework is FastAPI.'],
    [['pytorch', 'tensorflow', 'keras', 'sklearn', 'scikit', 'xgboost'], 'interests', 'His ML work so far is on the LLM side (RAG, embeddings, model evaluation), and he is currently exploring deep learning and computer vision.'],
    [['aws', 'gcp', 'sagemaker', 'bedrock', 'vertex'], 'amdocs-prod', 'His cloud experience is Azure OpenAI, with Docker, Kubernetes, Ansible and mCloud for deployment.'],
    [['mongodb', 'mongo', 'dynamodb', 'cassandra', 'firebase', 'supabase'], 'sk-data', 'For NoSQL he has used Couchbase, alongside PostgreSQL and Redis.'],
    [['mysql', 'oracle', 'sqlite', 'mssql'], 'sk-data', 'His relational database is PostgreSQL, including indexing and query optimization.'],
    [['llamaindex', 'haystack', 'autogen', 'crewai', 'dspy'], 'sk-genai', 'For LLM orchestration he uses LangChain and LangGraph.'],
    [['pinecone', 'weaviate', 'chroma', 'chromadb', 'faiss', 'qdrant', 'milvus', 'pgvector'], 'vog-rag', 'He has built semantic vector retrieval for production RAG at Vogueish, but that specific vector store isn’t named on his résumé.'],
    [['terraform', 'pulumi', 'puppet', 'helm'], 'amdocs-prod', 'For infrastructure automation he has used Ansible and Kubernetes.'],
    [['golang', 'rust', 'c++', 'cpp', 'c#', 'csharp', 'ruby', 'php', 'scala', 'kotlin', 'swift', 'dart', 'perl'], 'sk-lang', 'His main languages are Python and Java, plus SQL, TypeScript and Bash.'],
    [['angular', 'vue', 'svelte', 'jquery'], 'saas', 'On the frontend he has used React and Next.js.'],
    [['flutter', 'android', 'ios', 'reactnative'], 'sk-lang', 'His work is backend and AI focused rather than mobile.'],
    [['graphql', 'grpc', 'soap'], 'sk-backend', 'He designs RESTful APIs; that protocol isn’t on his résumé.'],
    [['spark', 'hadoop', 'airflow', 'flink', 'dbt', 'snowflake', 'databricks'], 'wh-arch', 'For data movement he has built event pipelines on Kafka and async Python.'],
    [['huggingface', 'transformers', 'ollama', 'vllm'], 'sk-genai', 'His LLM stack is Azure OpenAI, Gemini, and Whisper on Groq, orchestrated with LangChain and LangGraph.'],
    [['tableau', 'powerbi'], 'profile', 'He is an engineer rather than an analyst, so BI tools aren’t on his résumé.'],
    [['rabbitmq', 'sqs', 'pubsub', 'nats'], 'wh-arch', 'His message-queue experience is Kafka.'],
    [['gitlab', 'circleci', 'argocd'], 'amdocs-devops', 'His CI/CD experience is Jenkins pipelines.'],
  ];
  const NOT_LISTED_MAP = new Map();
  NOT_LISTED.forEach(([words, doc, note]) => words.forEach((w) => NOT_LISTED_MAP.set(w, { doc, note })));
  const PRETTY = { cpp: 'C++', 'c++': 'C++', 'c#': 'C#', csharp: 'C#', aws: 'AWS', gcp: 'GCP', mysql: 'MySQL', mongodb: 'MongoDB', mongo: 'MongoDB', pytorch: 'PyTorch', tensorflow: 'TensorFlow', graphql: 'GraphQL', llamaindex: 'LlamaIndex', huggingface: 'Hugging Face', reactnative: 'React Native', nestjs: 'NestJS', powerbi: 'Power BI', sklearn: 'scikit-learn', dynamodb: 'DynamoDB', chromadb: 'ChromaDB', pgvector: 'pgvector', rabbitmq: 'RabbitMQ', sqs: 'SQS', argocd: 'Argo CD', gitlab: 'GitLab', circleci: 'CircleCI', vllm: 'vLLM', dbt: 'dbt', ios: 'iOS', golang: 'Go', crewai: 'CrewAI', dspy: 'DSPy', autogen: 'AutoGen', xgboost: 'XGBoost', grpc: 'gRPC', sqlite: 'SQLite', mssql: 'SQL Server', faiss: 'FAISS', php: 'PHP' };
  const pretty = (w) => PRETTY[w] || w.charAt(0).toUpperCase() + w.slice(1);

  /* ---------- text processing ---------- */
  const STOP = new Set('a an the is are was were be been do does did has have had of to in on for with and or at by from as it its he his him she her they them their you your i me my we our what which who whom how when where why can could would should will shall about tell any some this that these those there please much many than then so if into just also ever mr sir ma am aniket kumar'.split(' '));
  const WEAK = new Set(['work', 'use', 'know', 'build', 'built', 'done', 'make', 'made', 'good', 'experience', 'experienc', 'familiar', 'skill', 'like', 'knowledge', 'hand', 'handson', 'tech', 'technology', 'stack']);
  const SYN = {
    llm: ['llm', 'langchain', 'langgraph', 'openai', 'gemini', 'genai'],
    ai: ['ai', 'llm', 'rag', 'agent'],
    genai: ['genai', 'llm', 'rag'],
    agent: ['agent', 'agentic', 'langgraph', 'autonomous'],
    rag: ['rag', 'retrieval', 'vector', 'embedding'],
    retrieval: ['retrieval', 'rag', 'vector'],
    internship: ['amdocs', 'vogueish'],
    intern: ['amdocs', 'vogueish'],
    job: ['available', 'role', 'hire'],
    hire: ['hire', 'available', 'role'],
    gpa: ['cgpa'], grade: ['cgpa'], marks: ['cgpa', 'percentage'],
    university: ['dtu', 'education'], college: ['dtu', 'education'],
    fast: ['latency', 'performance'], speed: ['latency', 'performance'],
    scale: ['throughput', 'request', 'uptime'],
    reliable: ['reliability', 'uptime', 'resilience'],
    test: ['test', 'tdd', 'testcontainer'],
    project: ['project', 'webhook', 'saas', 'meetai'],
    lead: ['leadership', 'mentor'], leadership: ['leadership', 'mentor'], team: ['mentor', 'agile'],
    cloud: ['azure', 'docker', 'kubernetes'],
    production: ['production', 'shipped', 'deploy'],
    speech: ['whisper', 'transcription'], voice: ['whisper', 'transcription'],
    kubernetes: ['kubernetes', 'k8s'], k8s: ['kubernetes'],
    spring: ['spring', 'java'], springboot: ['spring', 'java'],
    postgres: ['postgresql'], js: ['javascript', 'nodejs'],
    ml: ['llm', 'evaluation', 'deep', 'learning'], machine: ['llm', 'deep'],
    frontend: ['react', 'nextjs'], web: ['fastapi', 'react', 'nextjs', 'rest'],
  };
  const stem = (w) => {
    if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
    if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
    if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
    return w;
  };
  const rawTokens = (s) => s.toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/next\.?js/g, 'nextjs').replace(/node\.?js/g, 'nodejs').replace(/spring\s*boot/g, 'springboot')
    .replace(/react\s*native/g, 'reactnative').replace(/scikit[\s-]*learn/g, 'sklearn').replace(/power\s*bi/g, 'powerbi')
    .replace(/[^a-z0-9+#]+/g, ' ').split(' ')
    .filter((w) => w.length > 1 && !STOP.has(w));
  const tokens = (s) => rawTokens(s).map(stem);

  /* ---------- BM25 index ---------- */
  const K1 = 1.4, B = 0.7;
  const index = DOCS.map((d) => {
    const t = tokens(`${d.k} ${d.k} ${d.a} ${d.src}`); // keywords count double
    const tf = new Map();
    t.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
    return { d, tf, len: t.length };
  });
  const avgLen = index.reduce((s, x) => s + x.len, 0) / index.length;
  const df = new Map();
  index.forEach(({ tf }) => tf.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)));
  const idf = (w) => Math.log(1 + (index.length - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5));

  /* ---------- spelling: snap unknown words onto the vocabulary ---------- */
  const VOCAB = new Set([...rawTokens(DOCS.map((d) => `${d.k} ${d.a}`).join(' ')), ...NOT_LISTED_MAP.keys(), ...Object.keys(SYN)]);
  const lev = (a, b) => {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return dp[a.length][b.length];
  };
  const COMMON = new Set('worked working works experience projects project done knows built using used skills good does know hello thanks there where which their about would could should also with from have like make sure please team role roles join open based'.split(' '));
  const fix = (w) => {
    if (VOCAB.has(w) || COMMON.has(w) || w.length < 4 || /\d/.test(w)) return w;
    const max = w.length >= 7 ? 2 : 1;
    let best = w, bestD = max + 1;
    for (const v of VOCAB) {
      if (v.length < 4) continue;
      const d = lev(w, v);
      if (d < bestD) { best = v; bestD = d; }
    }
    return bestD <= max ? best : w;
  };

  function search(terms) {
    const expanded = new Map();
    terms.forEach((w) => {
      const weight = WEAK.has(w) ? 0.25 : 1;
      expanded.set(w, Math.max(expanded.get(w) || 0, weight));
      (SYN[w] || []).forEach((s) => { const st = stem(s); expanded.set(st, Math.max(expanded.get(st) || 0, 0.6 * weight)); });
    });
    return index.map(({ d, tf, len }) => {
      let s = 0, content = 0;
      expanded.forEach((wt, w) => {
        const f = tf.get(w);
        if (!f) return;
        const part = wt * idf(w) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * len / avgLen));
        s += part;
        if (wt >= 0.5) content += part;
      });
      return { d, s, content };
    }).filter((r) => r.s > 0).sort((a, b) => b.content - a.content || b.s - a.s);
  }

  /* ---------- intents that aren't résumé lookups ---------- */
  const GREETING = /^(hi+|hello|hey+|heya|yo|hola|namaste|good (morning|afternoon|evening))\b[\s!.,]*$/i;
  const INTENTS = [
    { re: /\b(thanks|thank you|thx|cheers|appreciate it)\b/i, say: () => `Happy to help. To talk to Aniket directly, email ${EMAIL}.` },
    { re: /^(bye|goodbye|see you|cya)\b/i, say: () => `Bye! If you’d like to continue with Aniket himself: ${EMAIL}.` },
    { re: /\b(who|what) are you\b|how (do|does) (you|this|it) work|are you (an? )?(ai|bot|llm|real|human|chatgpt)/i,
      say: () => `I’m a small retrieval system Aniket built into his portfolio. Your question is tokenized, spell-corrected and ranked with BM25 against ${DOCS.length} chunks of his résumé, all in your browser. If something isn’t on his résumé, I say so.` },
    { re: /\b(why|should).{0,30}\b(hire|choose|pick|consider)\b|\bstand ?out\b|\bstrengths?\b|\bbest (thing|project|work)\b|\bsell me\b/i,
      docs: ['amdocs-impact', 'vog-rag', 'wh-resil'], lead: 'Short version: he ships AI that works in production. ' },
    { re: /\b(weakness|weaknesses|salary|ctc|compensation|age|married|religion|caste)\b/i,
      say: () => `That isn’t something his résumé covers, and it’s better asked directly. You can reach Aniket at ${EMAIL}.` },
  ];

  /* ---------- UI ---------- */
  const thread = root.querySelector('.ask-thread');
  const form = root.querySelector('.ask-form');
  const input = form.querySelector('input');
  const chips = root.querySelectorAll('.ask-chip');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let runId = 0;
  let autoplay = true;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  // Render text where [1] / [2] become citation superscripts.
  const renderCited = (node, text, caret) => {
    node.replaceChildren();
    text.split(/(\[\d\])/g).forEach((part) => {
      const m = part.match(/^\[(\d)\]$/);
      if (m) node.append(el('sup', null, m[1])); else if (part) node.append(part);
    });
    if (caret) node.append(el('span', 'caret'));
  };

  async function stream(node, text, id) {
    for (let n = 0; n <= text.length; n += 4) {
      if (id !== runId) return false;
      renderCited(node, text.slice(0, n), true);
      thread.scrollTop = thread.scrollHeight;
      await sleep(14);
    }
    renderCited(node, text, false);
    return true;
  }

  function showSources(docs) {
    if (!docs.length) return;
    const src = el('div', 'sources');
    docs.forEach((d, i) => {
      const chip = el('span', 'src-chip');
      chip.append(el('b', null, String(i + 1)), ` ${d.src}`);
      src.append(chip);
    });
    thread.append(src);
    thread.scrollTop = thread.scrollHeight;
  }

  async function ask(q) {
    const id = ++runId;
    q = q.trim().slice(0, 200);
    if (!q) return;
    thread.replaceChildren();

    const qRow = el('div', 'q-row');
    qRow.append(el('div', 'q-bubble', q));
    thread.append(qRow);

    const status = el('div', 'status-line');
    const statusText = el('span', 'status-text', 'Reading the question');
    status.append(el('span', 'spin'), statusText);
    thread.append(status);
    await sleep(220);
    if (id !== runId) return;

    const answer = el('div', 'answer');

    /* 1 — intents: greetings, thanks, meta, hire-me, off-limits */
    if (GREETING.test(q)) {
      status.classList.add('done');
      statusText.textContent = 'Intent: greeting · no retrieval needed';
      thread.append(answer);
      await stream(answer, 'Hi! I’m Aniket’s résumé assistant. Ask me about his experience, projects or skills, for example what he built at Amdocs.', id);
      return;
    }
    const intent = INTENTS.find((it) => it.re.test(q));
    if (intent?.say) {
      status.classList.add('done');
      statusText.textContent = 'Intent matched · no retrieval needed';
      thread.append(answer);
      await stream(answer, intent.say(), id);
      return;
    }

    /* 2 — tokens, spelling, unknown-tech check */
    const t0 = performance.now();
    const raw = rawTokens(q.replace(/^(hi|hello|hey)[,!.\s]+/i, ''));
    const fixedRaw = raw.map(fix);
    const corrections = raw.map((w, i) => (w !== fixedRaw[i] ? [w, fixedRaw[i]] : null)).filter(Boolean);
    const unknownTech = [...new Set(fixedRaw.filter((w) => NOT_LISTED_MAP.has(w)))];
    const terms = fixedRaw.map(stem);

    /* 3 — retrieve */
    const scored = intent?.docs
      ? intent.docs.map((d, i) => ({ d: byId[d], s: 10 - i, content: 10 - i }))
      : search(terms);
    const ms = (performance.now() - t0).toFixed(2);
    const top = scored[0]?.content || 0;
    let hits = intent?.docs ? scored.slice() : (top >= 1.6 ? scored.filter((r) => r.content >= top * 0.55).slice(0, 2) : []);
    if (unknownTech.length) {
      // the honest "closest match" chunks lead; keyword hits come second
      const rel = unknownTech.map((w) => byId[NOT_LISTED_MAP.get(w).doc]).filter((d, i, a) => a.indexOf(d) === i);
      hits = [...rel.map((d) => scored.find((r) => r.d === d) || { d, s: 0, content: 0 }), ...hits.filter((h) => !rel.includes(h.d))].slice(0, 2);
    }

    statusText.textContent = `BM25 over ${DOCS.length} chunks`;
    await sleep(300);
    if (id !== runId) return;
    status.classList.add('done');
    const fixNote = corrections.length ? ` · read “${corrections[0][0]}” as “${corrections[0][1]}”` : '';
    statusText.textContent = `Retrieved ${Math.min(3, Math.max(scored.length, hits.length))} of ${DOCS.length} chunks · ${ms} ms${fixNote}`;

    const shown = [...hits];
    scored.forEach((r) => { if (shown.length < 3 && !shown.some((s) => s.d === r.d)) shown.push(r); });
    if (shown.length) {
      const list = el('div', 'chunks');
      const maxS = Math.max(...shown.map((r) => r.s), 1);
      shown.forEach((r, i) => {
        const row = el('div', 'chunk' + (hits.some((h) => h.d === r.d) ? ' used' : ''));
        const meter = el('span', 'meter');
        const fill = el('b');
        meter.append(fill);
        row.append(el('span', 'idx', String(i + 1)), el('span', 'src', r.d.src), meter, el('span', 'score', r.s ? r.s.toFixed(2) : 'rule'));
        row.style.animationDelay = `${i * 60}ms`;
        list.append(row);
        requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.transform = `scaleX(${r.s ? Math.min(1, r.s / maxS) : 1})`)));
      });
      thread.append(list);
    }
    await sleep(320);
    if (id !== runId) return;
    thread.append(answer);

    /* 4 — extractive answer */
    let text = '';
    const cited = [];
    const cite = (d) => { let i = cited.indexOf(d); if (i < 0) { cited.push(d); i = cited.length - 1; } return `[${i + 1}]`; };
    if (unknownTech.length) {
      const names = unknownTech.map(pretty);
      const listed = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)} aren’t` : `${names[0]} isn’t`;
      const notes = [...new Set(unknownTech.map((w) => NOT_LISTED_MAP.get(w).note))];
      text = `No, ${listed} on his résumé. ` + notes.map((note) => {
        const w = unknownTech.find((x) => NOT_LISTED_MAP.get(x).note === note);
        return `${note} ${cite(byId[NOT_LISTED_MAP.get(w).doc])}`;
      }).join(' ');
    } else if (hits.length) {
      const yes = /^(does|do|did|has|have|is|can|was)\b/i.test(q) ? 'Yes. ' : '';
      text = (intent?.lead || yes) + hits.map((h) => `${h.d.a.replace(/^Yes\. /, '')} ${cite(h.d)}`).join(' ');
    } else {
      text = `That isn’t in Aniket’s résumé, so I won’t guess. Try one of the questions below, or email him at ${EMAIL}.`;
    }
    if (!(await stream(answer, text, id))) return;
    showSources(cited);
  }

  const stopAutoplay = () => { autoplay = false; };
  input.addEventListener('focus', stopAutoplay);
  input.addEventListener('pointerdown', stopAutoplay);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    stopAutoplay();
    const q = input.value;
    input.value = '';
    ask(q);
  });
  chips.forEach((c) => c.addEventListener('click', () => { stopAutoplay(); ask(c.textContent); }));

  window.askResume = (q) => { stopAutoplay(); root.scrollIntoView({ block: 'center' }); if (q) ask(q); else input.focus({ preventScroll: true }); };

  /* ---------- first visit: type one question so people see it work ---------- */
  const FIRST = 'Has Aniket shipped LLM agents to production?';
  const play = async () => {
    await sleep(1200);
    if (!autoplay || document.documentElement.hasAttribute('data-editing')) return;
    if (reduce) { ask(FIRST); return; }
    for (let i = 1; i <= FIRST.length; i++) {
      if (!autoplay) { input.value = ''; return; }
      input.value = FIRST.slice(0, i);
      await sleep(i % 8 === 0 ? 70 : 32);
    }
    await sleep(300);
    if (!autoplay) return;
    input.value = '';
    ask(FIRST);
  };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.4 });
  io.observe(root);
})();
