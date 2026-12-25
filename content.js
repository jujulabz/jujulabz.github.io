window.SITE = {
  name: "Melissa",
  photo: "images/Headshot.jpg",
  tagline: "Are you a recruiter, a peer, a friend, or just a curious stranger? Everyone's welcome! Come check out the cool things I'm learning and building with AI.",
  // Each string is its own paragraph in the About me section.
  about: [
      "Hi everyone! I'm a computer science student at Columbus State Community College, heading into my final semester in Spring 2027.",
    "After I graduate, I'll be transferring to an online program to finish my undergraduate degree.",
    " I've also been working with AI to support my coding, I'm excited to share what I've learned and built here.",
  ],
  // Shown as the "Fun facts" panel beside the About me text. Add, remove or reword freely.
  facts: [
    { label: "Favorite show?", value: "The Good Place" },
    { label: "Hidden Talent", value: "Art! In middle school, I drew our school's mascot, and my artwork was displayed at the Riffe Gallery in downtown Columbus." },
    { label: "Hobbies", value: "Guitar, Crossword Puzzles, Gym, Reading, Programming, Traveling" },
    { label: "Countries Visited", value: "Guatemala, El Salvador, Cuba, Honduras" }
  ],

  links: {
    github: "https://github.com/jujulabz",
    githubUser: "jujulabz",
    linkedin: "https://www.linkedin.com/in/melissa-j-palmer/",
    email: "melissajpalmer123@gmail.com"
  },

  projects: [
    {
      title: "SmArtt-Scheduler",
      status: "In Development",
      summary: "As part of my Capstone class I created SmArtt Scheduler, an extension that helps students get course recommendations in seconds.",
      tags: ["JavaScript", "Capstone"],
      repo: "https://github.com/jujulabz/SmArtt-Scheduler",
      demo: "",
      image: "images/smartt-logo-512.png"
    },
    {
      title: "Brain Storm App",
      status: "In Development",
      summary: "A research paper planner that turns scattered ideas into a structured outline with a live preview. Built with React 18 and Tailwind CSS 4.",
      tags: ["React 18", "Tailwind CSS 4"],
      repo: "https://github.com/jujulabz/Brain-storm-App",
      demo: "https://heaps-skip-62838658.figma.site/",
      image: "images/app-icon.svg"
    },
    {
      title: "Personal Portfolio",
      status: "Live",
      summary: "This site. A responsive, dependency-free portfolio with a project carousel, live GitHub feed, reading shelf and visitor reviews.",
      tags: ["HTML", "CSS", "JavaScript"],
      repo: "https://github.com/jujulabz/jujulabz.github.io",
      demo: "",
      image: "images/Portfoliologo.svg"
    }
  ],
  learning: ["AI Fluency: Framework and foundations via Claude Academy", "Claude 101 via Claude Academy", "Java"],
  comments: {
    repo: "jujulabz/jujulabz.github.io",
    repoId: "R_kgDOWeLatQ",
    category: "Blog Comments",
    categoryId: "DIC_kwDOWeLatc4DOTG2"
  },
  // Disqus: paste your site's shortname from disqus.com/admin (Settings → General).
  disqus: {
    shortname: "https-jujulabz-github-io"
  },
  // Reviews you approve.
  // 1. Make a free form at formspree.io and paste its address (https://formspree.io/f/xxxxxxxx) below.
  //    Every review someone submits is emailed to you; nothing shows on the site by itself.
  // 2. To publish one, copy it into "approved". rating is 1-5, role and date are optional.
  reviews: {
    formEndpoint: "https://formspree.io/f/xljnadjr",
    approved: [
      // { name: "Jane Doe", role: "Classmate", rating: 5, message: "Great teammate!", date: "Dec 2026" }
    ]
  },
  certifications: [
    {
      name: "AWS Certified Cloud Practitioner",
      issuer: "Amazon Web Services Training and Certification",
      issued: "12/14/2025",
      expires: "12/14/2028",
      url: "https://www.credly.com/badges/f1cd0924-9391-4151-a7de-b5adda30341e/public_url",
      badge: "images/aws-certified-cloud-practitioner.png"
    }
  ],
  repo: {
    owner: "jujulabz",
    name: "jujulabz.github.io",
    branch: "main",
    booksPath: "books.js"
  }
};
