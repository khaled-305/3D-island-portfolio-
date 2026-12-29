export const caseStudies = [
  {
    slug: "scaling-bulkflare",
    client: "Bulkflare",
    discipline: "Platform engineering",
    title: "Scaling the Bulkflare backend",
    summary: "I optimized PostgreSQL queries and cut response times from 300 ms to under 100 ms.",
    period: "2025 – present",
    role: "Senior Full-Stack Software Engineer / Technical Lead",
    technology: ["Node.js", "TypeScript", "PostgreSQL", "Cloudflare"],
    inquiry: "Discuss backend performance",
    sections: [
      {
        title: "The problem",
        text: "Bulkflare needed reliable backend services for a platform handling millions of requests each day. Some database queries across its larger datasets took 300 ms to return.",
      },
      {
        title: "My contribution",
        text: "I architected backend services using Node.js, TypeScript, Python, PostgreSQL, and Cloudflare infrastructure. I focused on the way the application accessed its data, optimizing queries and data-access patterns while keeping the infrastructure simple enough to operate.",
      },
      {
        title: "The result",
        text: "The services supported 10 million requests per day. Query response time fell from 300 ms to under 100 ms.",
      },
    ],
  },
  {
    slug: "engineering-review-tools",
    client: "Bulkflare",
    discipline: "Engineering automation",
    title: "Reducing manual code review",
    summary: "I built review tools with the OpenAI API and LangChain to flag inconsistencies across modules.",
    period: "2025 – present",
    role: "Senior Full-Stack Software Engineer / Technical Lead",
    technology: ["OpenAI API", "LangChain", "RAG"],
    inquiry: "Discuss workflow automation",
    sections: [
      {
        title: "The problem",
        text: "Reviewing code meant looking across several kinds of issues, from security concerns in a backend service to inconsistencies in how different modules were built. That work took time from the engineering team.",
      },
      {
        title: "My contribution",
        text: "I built internal tools using the OpenAI API, LangChain, retrieval-augmented generation, and custom prompts. The workflows automated parts of code review, helped identify architectural inconsistencies, and supported security audits.",
      },
      {
        title: "The result",
        text: "The tools reduced the time engineers spent on manual review by 30%.",
      },
    ],
  },
  {
    slug: "hospital-management-backend",
    client: "Tenece Professional Services",
    discipline: "Backend architecture",
    title: "Hospital management APIs",
    summary: "I designed the backend for Tenece’s hospital management system, including authentication, data schemas, and integrations.",
    period: "During my 2020 – 2025 role",
    role: "Lead / Senior Software Engineer",
    technology: ["REST", "GraphQL", "Database design"],
    inquiry: "Discuss API architecture",
    sections: [
      {
        title: "The problem",
        text: "Tenece’s hospital management system needed a reliable backend connecting application features, data, and integrations. Changes to that foundation affected the team’s ability to maintain the application and deliver features.",
      },
      {
        title: "My contribution",
        text: "I owned the backend architecture and API design. I implemented REST and GraphQL APIs, authentication, database schemas, integrations, and the business logic behind the application.",
      },
      {
        title: "The result",
        text: "The backend work improved reliability and maintainability and supported feature delivery for the hospital management system.",
      },
    ],
  },
];

export const experiences = [
  {
    company: "Bulkflare",
    title: "Senior Full-Stack Software Engineer / Technical Lead",
    date: "2025 – present",
    description: "I architect backend services, optimize data access, and build AI-assisted engineering tools. I also mentor engineers on defensive design, architecture, and code quality.",
  },
  {
    company: "Tenece Professional Services",
    title: "Lead / Senior Software Engineer",
    date: "2020 – 2025",
    description: "I led software delivery for clients in government, healthcare, and education, including platforms supporting 37 universities. I helped raise engineering standards across a team of 15 developers.",
  },
  {
    company: "Verified Creators",
    title: "Senior Full-Stack Software Engineer",
    date: "2018 – 2020",
    description: "I built full-stack features, helped scope projects, and improved application response time by 40% by addressing frontend and backend bottlenecks.",
  },
  {
    company: "VirtuallyPros",
    title: "Senior Software Engineer",
    date: "2017 – 2018",
    description: "I led project development, shipped features across web, mobile, and backend applications, and mentored junior engineers.",
  },
  {
    company: "Freelance",
    title: "Software Developer",
    date: "2016 – 2017",
    description: "I worked directly with clients on web, mobile, and backend products, from requirements and software design through testing and deployment support.",
  },
];

export const projects = [
  {
    name: "iPhone product page",
    description: "A product-page study in scroll animation and interactive 3D, built with Three.js, GSAP, and Next.js.",
    link: "https://iphone-15-website-sand.vercel.app/",
    action: "Open demo",
  },
  {
    name: "YouTube clone",
    description: "A responsive video browser with channel pages, related videos, and filtering using the YouTube API.",
    link: "https://adorable-licorice-000394.netlify.app/",
    action: "Open demo",
  },
  {
    name: "Food delivery app",
    description: "A full-stack storefront with product categories, a shopping cart, and Google sign-in.",
    link: "https://astonishing-profiterole-37547b.netlify.app/",
    action: "Open demo",
  },
  {
    name: "Ride-hailing mobile app",
    description: "A React Native project using Google Maps for directions, Stripe for payments, and PostgreSQL for storage.",
    link: "https://github.com/khaled-305/React-Native-Uber-Clone",
    action: "View source",
  },
  {
    name: "Real-time crypto order book",
    description: "A React and TypeScript interface for viewing and grouping live order book updates over WebSocket.",
    link: "https://clinquant-hamster-ad6502.netlify.app/",
    action: "Open demo",
  },
  {
    name: "Hospital management demo",
    description: "A public portfolio project covering patient registration, appointments, records, and SMS notifications.",
    link: "https://github.com/khaled-305/Hospital-Management-System-",
    action: "View source",
  },
];
