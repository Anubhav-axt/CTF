const challenges = [
  {
    title: "Cookie Jar Diary",
    slug: "cookie-jar-diary",
    category: "Web",
    difficulty: "Easy",
    points: 100,
    description: "A tiny scrapbook blog stores a secret in a careless browser cookie. Inspect how the page remembers visitors and recover the flag.",
    hint: "Cookies can hold more than session preferences. Inspect names and values carefully.",
    flag: "flag{cookie_crumble_capture}",
    attachments: [{ label: "Mini blog notes", url: "/assets/challenges/cookie-jar-diary.txt" }],
    isDaily: true
  },
  {
    title: "Penguin Permission Parade",
    slug: "penguin-permission-parade",
    category: "Linux",
    difficulty: "Easy",
    points: 100,
    description: "A Linux folder listing was torn out of a notebook. Decode the permissions and identify which file only the owner can execute.",
    hint: "Read the permission bits from left to right: owner, group, then everyone else.",
    flag: "flag{chmod_knows_the_way}",
    attachments: [{ label: "Permission listing", url: "/assets/challenges/permissions-listing.txt" }]
  },
  {
    title: "Postcard From Nowhere",
    slug: "postcard-from-nowhere",
    category: "OSINT",
    difficulty: "Medium",
    points: 100,
    description: "A photo caption mentions a clock tower, a glass footbridge, and a river bend. Use open-source reasoning to identify the city hidden in the note.",
    hint: "The clue points to a very photographed pedestrian bridge near a landmark clock tower.",
    flag: "flag{london_bridge_notes}",
    attachments: [{ label: "Caption card", url: "/assets/challenges/postcard-caption.txt" }]
  },
  {
    title: "Sticker Cipher",
    slug: "sticker-cipher",
    category: "Cryptography",
    difficulty: "Easy",
    points: 100,
    description: "A sheet of alphabet stickers was shifted three places to the right. Reverse the classic substitution to reveal the message.",
    hint: "This is Caesar's favorite scrapbook trick. Shift letters back by three.",
    flag: "flag{caesar_keeps_stickers}",
    attachments: [{ label: "Cipher strip", url: "/assets/challenges/sticker-cipher.txt" }]
  },
  {
    title: "Packet Picnic",
    slug: "packet-picnic",
    category: "Networking",
    difficulty: "Medium",
    points: 100,
    description: "A packet summary contains a chatty DNS request. Find the odd subdomain that carries the flag phrase.",
    hint: "DNS labels are separated by dots, and one label looks like encoded text.",
    flag: "flag{dns_picnic_packet}",
    attachments: [{ label: "Packet notes", url: "/assets/challenges/packet-picnic.log" }]
  },
  {
    title: "Ribbon Reversal",
    slug: "ribbon-reversal",
    category: "Reverse Engineering",
    difficulty: "Hard",
    points: 100,
    description: "A tiny pseudo-binary compares input after reversing it and adding a prefix. Read the logic and recover the accepted flag.",
    hint: "The check reverses only the secret core before wrapping it in flag braces.",
    flag: "flag{reverse_the_ribbon}",
    attachments: [{ label: "Pseudo binary", url: "/assets/challenges/ribbon-reversal.c" }]
  },
  {
    title: "Ink Spill Evidence",
    slug: "ink-spill-evidence",
    category: "Forensics",
    difficulty: "Medium",
    points: 100,
    description: "A recovered note has visible text and hidden metadata. Follow the forensic trail to find the original author tag.",
    hint: "Metadata often survives even when the visible content is edited.",
    flag: "flag{metadata_left_ink}",
    attachments: [{ label: "Recovered note metadata", url: "/assets/challenges/ink-spill-evidence.txt" }]
  },
  {
    title: "Layer Cake Image",
    slug: "layer-cake-image",
    category: "Steganography",
    difficulty: "Hard",
    points: 100,
    description: "An image recipe was exported as text. The visible layer says nothing useful, but the least significant layer tells the truth.",
    hint: "Look at the last bit of each byte in the provided layer data.",
    flag: "flag{least_layer_cake}",
    attachments: [{ label: "Layer bytes", url: "/assets/challenges/layer-cake-bytes.txt" }]
  },
  {
    title: "Console Confetti",
    slug: "console-confetti",
    category: "JavaScript",
    difficulty: "Easy",
    points: 100,
    description: "A playful script hides a flag by joining scattered confetti pieces. Read the source and reconstruct the exact value.",
    hint: "Arrays and joins can turn small harmless strings into one important string.",
    flag: "flag{arrays_throw_confetti}",
    attachments: [{ label: "Confetti script", url: "/assets/challenges/console-confetti.js" }]
  },
  {
    title: "Odd Sock Drawer",
    slug: "odd-sock-drawer",
    category: "Miscellaneous",
    difficulty: "Medium",
    points: 100,
    description: "A list of paired values has one odd entry that refuses to match. Find the unique value and format it as the final flag.",
    hint: "Every value appears exactly twice except one.",
    flag: "flag{lonely_sock_313}",
    attachments: [{ label: "Drawer inventory", url: "/assets/challenges/odd-sock-drawer.txt" }]
  }
];

const users = [
  {
    username: "mira",
    email: "mira@cyberctf.local",
    password: "PlayerPass123!",
    avatar: "https://api.dicebear.com/9.x/thumbs/svg?seed=mira"
  }
];

module.exports = {
  challenges,
  users
};
