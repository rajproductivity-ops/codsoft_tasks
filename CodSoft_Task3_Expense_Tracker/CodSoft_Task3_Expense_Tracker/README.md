# Pennywise — CodSoft Task 3: Expense Tracker

A responsive personal finance dashboard built using HTML5, CSS3 and vanilla JavaScript.

## Features
- Add income and expense transactions
- Validate transaction description, amount and date
- Display transaction history with date and category
- Automatically calculate total income, expenses and current balance
- Store transactions using browser Local Storage
- Edit and delete transactions
- Filter transactions by type and category
- Search transactions by description or category
- Summary cards for balance, income and expenses
- Category-wise expense breakdown
- Currency formatting in Indian Rupees (INR)
- Responsive desktop and mobile interface

## Run locally
1. Extract the project folder.
2. Open `index.html` in a modern browser.
3. No build tools or external packages are required.

## Data storage
Transactions are stored in browser Local Storage under `pennywise_transactions_v1`. The data remains in the same browser on the same device until its site data is cleared.

## Technologies
HTML5, CSS3, JavaScript (ES6), Local Storage API

## Important note
This is a frontend-only educational project. It does not connect to a bank, payment provider, database, or cloud account. The category chart is calculated from the transactions saved in the browser.
