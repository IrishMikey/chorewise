export const DEFAULT_TASKS: Array<{
  name: string;
  frequency: "daily" | "weekly" | "monthly";
  sort_order: number;
}> = [
  { name: "Cooker", frequency: "daily", sort_order: 0 },
  { name: "Rubbish", frequency: "daily", sort_order: 1 },

  { name: "Hoover", frequency: "weekly", sort_order: 0 },
  { name: "Mop", frequency: "weekly", sort_order: 1 },
  { name: "Surfaces & sink", frequency: "weekly", sort_order: 2 },
  { name: "Oven & microwave", frequency: "weekly", sort_order: 3 },
  { name: "Mirror", frequency: "weekly", sort_order: 4 },
  { name: "Tea towels", frequency: "weekly", sort_order: 5 },
  { name: "Recycling", frequency: "weekly", sort_order: 6 },

  { name: "Windows", frequency: "monthly", sort_order: 0 },
  { name: "Couch", frequency: "monthly", sort_order: 1 },
  { name: "Restock check", frequency: "monthly", sort_order: 2 },
];

export const DEFAULT_SUPPLIES: string[] = [
  "Cooking oil",
  "Cleaning supplies",
  "Spices & herbs",
  "Room spray",
];
