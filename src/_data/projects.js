export default {
  featured: {
    name: "vimgym",
    tagline: "Interactive Vim training game",
    description:
      "Practice and hone your Vim motions across interactive levels, in how few keystrokes can you get from A to B? With crowd-sourced percentile rankings, and a live plain-English motion log powered by vimsplain.",
    url: "https://vim-gym.netlify.app/",
    links: [
      { label: "Try vimgym", url: "https://vim-gym.netlify.app/", primary: true },
      { label: "GitHub", url: "https://github.com/oller/vimgym" },
    ],
  },
  packages: [
    {
      name: "vimsplain",
      description:
        "TypeScript and JavaScript package that parses and explains Vim keystroke sequences in plain English. Built for and powering vimgym's motion log.",
      url: "https://www.npmjs.com/package/vimsplain",
      links: [
        { label: "npm", url: "https://www.npmjs.com/package/vimsplain" },
        {
          label: "GitHub",
          url: "https://github.com/oller/vimgym/tree/main/packages/vimsplain",
        },
      ],
    },
    {
      name: "slidev-theme-tokyo-night-storm",
      description:
        "A dark-only Slidev presentation theme inspired by Tokyo Night Storm.",
      url: "https://www.npmjs.com/package/slidev-theme-tokyo-night-storm",
      links: [
        {
          label: "npm",
          url: "https://www.npmjs.com/package/slidev-theme-tokyo-night-storm",
        },
        {
          label: "GitHub",
          url: "https://github.com/oller/slidev-theme-tokyo-night-storm",
        },
      ],
    },
    {
      name: "slidev-theme-nord",
      description:
        "A Nord-inspired Slidev presentation theme supporting both dark and light colour schemes.",
      url: "https://www.npmjs.com/package/slidev-theme-nord",
      links: [
        { label: "npm", url: "https://www.npmjs.com/package/slidev-theme-nord" },
        { label: "GitHub", url: "https://github.com/oller/slidev-theme-nord" },
      ],
    },
  ],
};
