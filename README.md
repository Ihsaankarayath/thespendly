# Spendly.

A simple budget planner for students in Bangalore. Plan your month before you live it, then track what you actually spend.

**Live site:** https://thespendly.com

## What you can do

- **Plan** your monthly income, spending and savings target
- **Add expenses** by typing, or just say it out loud
- **Track** everything on the dashboard and in your history
- **Set goals** and save towards them
- **Ask the AI assistant** about your spending
- **Get a monthly PDF report** by email

## Add expenses by voice

Open `thespendly.com/voice`, tap the orb and say something like *"Spent 120 on chai"*. It works in English, Malayalam and other languages. Gemini picks out the amount and category, and you confirm before it saves. If it can't understand, you can enter it manually.

Tip: add that page to your phone's home screen for quick access.

## Categories

Accommodation, Food, Transport, Bills, Education, Personal, Entertainment, Emergency, Fitness, Sports and Splurge. Each has its own sub-categories.

## Built with

- [Lovable](https://lovable.dev) for the app
- [Supabase](https://supabase.com) for the database and login
- Google sign-in
- Gemini for the AI assistant and voice entry

## Run it yourself

```bash
git clone <your-repo-url>
cd spendly
npm install
npm run dev
```


## Privacy

Every user's data is private to them. There are no shared budgets. Voice recordings aren't saved, only the final expense.

## Made by

Ihsan Karayath
