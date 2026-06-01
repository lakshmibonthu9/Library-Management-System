Flask-based Library Management (in-memory demo)

Files added:
- `app.py` — Flask backend (in-memory users, books, transactions)
- `templates/` — `base.html`, `home.html`, `login.html`, `student.html`, `admin.html`, `reports.html`
- `static/css/style.css` — styling
- `static/js/main.js` — small helper
- `requirements.txt` — Flask dependency

How to run (Windows / PowerShell):

1. Create (and activate) a virtual environment (optional but recommended):

```powershell
cd "c:\Users\Nicky\OneDrive\Desktop\Library Manage"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. Install dependencies:

```powershell
pip install -r requirements.txt
```

3. Run the app:

```powershell
python app.py
```

4. Open http://127.0.0.1:5000

Defaults:
- Admin: `admin` / `admin`
- Student: `student1` / `pass`

Notes:
- Data lives in memory; restarting the app resets books and transactions.
- The code is intentionally simple for learning; feel free to ask for comments or walkthroughs.
