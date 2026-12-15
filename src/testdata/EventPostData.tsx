import type { Event, LayoutObject } from "@/lib/events";
import { EventData } from "@/lib/events";
/**
 * Test events covering all four supported layouts:
 * 0 = layout variant A
 * 1 = layout variant B
 * 2 = layout variant C
 * 3 = layout variant D
 *
 * make all images pull from public /image/image.png or /image/postbg.jpg
 */
export const testEvents: Event[] = [
  {
    id: 1,
    name: "Summer Festival",
    description: "A celebration of music, food and summer.",
    from: "2026-07-10T14:00:00.000Z",
    till: "2026-07-10T23:00:00.000Z",
    tags: [1, 2],
    "place-data": "Central Park",
    layout: 0,
    data: [
      {
        text: "Join us for an unforgettable summer festival!",
        image: "/images/image.png",
        slogan: "Make memories that last forever"
      }
    ],
    "owner-id": 1,
    "owner-name": "John Smith",
    repeating: "",
    access: ["public", "wheelchair accessible"],
    "owner-picture": "/images/image.png",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Enjoy live music, delicious food and amazing company.",
          image: "/images/image.png",
        },
        "layout-variant": 0
      }
    ],
    collaborators: [
      {
        "collaborator-id": 2,
        "collaborator-name": "Jane Doe",
        "collaborator-picture": "/images/image.png"
      }
    ],
    visible: true,
    colors: ["#FF5733", "#FFC300"]
  },
  {
    id: 2,
    name: "Photography Workshop",
    description: "Learn the art of photography.",
    from: "2026-07-15T09:00:00.000Z",
    till: "2026-07-15T16:00:00.000Z",
    tags: [3, 4],
    "place-data": "Creative Studio",
    layout: 1,
    data: [
      {
        text: "Discover your creative perspective.",
        image: "/images/postbg.jpg"
      }
    ],
    "owner-id": 2,
    "owner-name": "Jane Doe",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/postbg.jpg",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Bring your camera and learn from professional photographers."
        },
        "layout-variant": 1
      }
    ],
    collaborators: [],
    visible: true,
    colors: ["#3498DB", "#2ECC71"]
  },
  {
    id: 3,
    name: "Startup Networking",
    description: "Meet entrepreneurs and innovators.",
    from: "2026-07-20T17:00:00.000Z",
    till: "2026-07-20T21:00:00.000Z",
    tags: [5, 6],
    "place-data": "Innovation Hub",
    layout: 2,
    data: [
      {
        text: "Connect with the next generation of innovators.",
        image: "/images/image.png",
        slogan: "Ideas become reality together"
      }
    ],
    "owner-id": 3,
    "owner-name": "Michael Brown",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/image.png",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Expand your network and exchange ideas with inspiring people."
        },
        "layout-variant": 2
      }
    ],
    collaborators: [
      {
        "collaborator-id": 1,
        "collaborator-name": "John Smith",
        "collaborator-picture": "/images/postbg.jpg"
      }
    ],
    visible: true,
    colors: ["#8E44AD", "#E74C3C"]
  },
  {
    id: 4,
    name: "Community Picnic",
    description: "An afternoon of food, games and friendship.",
    from: "2026-07-25T12:00:00.000Z",
    till: "2026-07-25T18:00:00.000Z",
    tags: [1, 7],
    "place-data": "Riverside Park",
    layout: 3,
    data: [
      {
        text: "Bring your family and enjoy a relaxing day outdoors.",
        image: "/images/postbg.jpg",
        slogan: "Good food, great people, beautiful moments"
      }
    ],
    "owner-id": 4,
    "owner-name": "Emily White",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/image.png",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Games, music, food and activities for everyone."
        },
        "layout-variant": 3
      }
    ],
    collaborators: [],
    visible: true,
    colors: ["#27AE60", "#F1C40F"]
  },
  {
    id: 5,
    name: "Tech Conference",
    description: "Explore the latest technology trends.",
    from: "2026-08-01T08:00:00.000Z",
    till: "2026-08-01T19:00:00.000Z",
    tags: [1,4],
    "place-data": "Convention Center",
    layout: 0,
    data: [
      {
        text: "Discover the future of technology.",
        image: "/images/postbg.jpg",
        slogan: "Innovation starts here"
      }
    ],
    "owner-id": 5,
    "owner-name": "David Miller",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/postbg.jpg",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Talks, demonstrations and networking with technology experts."
        },
        "layout-variant": 0
      }
    ],
    collaborators: [
      {
        "collaborator-id": 3,
        "collaborator-name": "Michael Brown",
        "collaborator-picture": "/images/image.png"
      }
    ],
    visible: true,
    colors: ["#34495E", "#1ABC9C"]
  },
  {
    id: 6,
    name: "Yoga in the Park",
    description: "Relax, breathe and recharge.",
    from: "2026-08-05T07:00:00.000Z",
    till: "2026-08-05T09:00:00.000Z",
    tags: [3,1],
    "place-data": "Botanical Garden",
    layout: 1,
    data: [
      {
        text: "Start your morning with mindfulness and movement.",
        image: "/images/postbg.jpg"
      }
    ],
    "owner-id": 6,
    "owner-name": "Sarah Johnson",
    repeating: "weekly",
    access: ["public"],
    "owner-picture": "/images/image.png",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Suitable for beginners and experienced yoga practitioners."
        },
        "layout-variant": 1
      }
    ],
    collaborators: [],
    visible: true,
    colors: ["#16A085", "#A3CB38"]
  },
  {
    id: 7,
    name: "Art Exhibition",
    description: "Discover contemporary artists and their work.",
    from: "2026-08-12T10:00:00.000Z",
    till: "2026-08-12T20:00:00.000Z",
    tags: [2,3],
    "place-data": "Modern Art Gallery",
    layout: 2,
    data: [
      {
        text: "Experience creativity in every corner.",
        image: "/images/image.png",
        slogan: "Art speaks where words cannot"
      }
    ],
    "owner-id": 7,
    "owner-name": "Olivia Wilson",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/postbg.jpg",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Explore paintings, sculptures and experimental installations."
        },
        "layout-variant": 2
      }
    ],
    collaborators: [
      {
        "collaborator-id": 4,
        "collaborator-name": "Emily White",
        "collaborator-picture": "/images/postbg.jpg"
      }
    ],
    visible: true,
    colors: ["#9B59B6", "#F39C12"]
  },
  {
    id: 8,
    name: "Food Truck Festival",
    description: "Taste delicious dishes from local food trucks.",
    from: "2026-08-18T11:00:00.000Z",
    till: "2026-08-18T22:00:00.000Z",
    tags: [3,4],
    "place-data": "Market Square",
    layout: 3,
    data: [
      {
        text: "Explore flavors from around the world.",
        image: "/images/postbg.jpg",
        slogan: "One place, endless flavors"
      }
    ],
    "owner-id": 8,
    "owner-name": "Daniel Taylor",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/image.png",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Enjoy street food, desserts and refreshing drinks."
        },
        "layout-variant": 3
      }
    ],
    collaborators: [],
    visible: true,
    colors: ["#E67E22", "#E74C3C"]
  },
  {
    id: 9,
    name: "Live Music Night",
    description: "An evening filled with live performances.",
    from: "2026-08-22T19:00:00.000Z",
    till: "2026-08-22T23:59:00.000Z",
    tags: [1,2],
    "place-data": "Open Air Stage",
    layout: 0,
    data: [
      {
        text: "Experience unforgettable live performances.",
        image: "/images/image.png",
        slogan: "Feel the rhythm, live the moment"
      }
    ],
    "owner-id": 9,
    "owner-name": "Sophia Anderson",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/postbg.jpg",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Local bands and special guest performances."
        },
        "layout-variant": 0
      }
    ],
    collaborators: [
      {
        "collaborator-id": 5,
        "collaborator-name": "David Miller",
        "collaborator-picture": "/images/image.png"
      }
    ],
    visible: true,
    colors: ["#2C3E50", "#E84393"]
  },
  {
    id: 10,
    name: "Design Thinking Workshop",
    description: "Learn how to solve problems creatively.",
    from: "2026-08-30T09:00:00.000Z",
    till: "2026-08-30T15:00:00.000Z",
    tags: [5,2],
    "place-data": "Creative Workspace",
    layout: 2,
    data: [
      {
        text: "Turn complex challenges into creative solutions.",
        image: "/images/postbg.jpg",
        slogan: "Think differently. Create boldly."
      }
    ],
    "owner-id": 10,
    "owner-name": "Lucas Martin",
    repeating: "",
    access: ["public"],
    "owner-picture": "/images/image.png",
    "detail-data": [
      {
        "component-type": "text",
        data: {
          text: "Collaborate, experiment and develop innovative ideas."
        },
        "layout-variant": 2
      }
    ],
    collaborators: [
      {
        "collaborator-id": 6,
        "collaborator-name": "Sarah Johnson",
        "collaborator-picture": "/images/postbg.jpg"
      }
    ],
    visible: true,
    colors: ["#2980B9", "#6C5CE7"]
  }
];