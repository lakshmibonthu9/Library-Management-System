from flask import Flask, render_template, request, redirect, url_for, session, flash
from datetime import datetime

# Simple in-memory Flask app for Library Management
# No database — data resets when the app restarts.

app = Flask(__name__)
app.secret_key = 'dev-secret-key'  # for demo only; change in production

# In-memory data
users = [
    {'username': 'admin', 'password': 'admin', 'role': 'admin', 'name': 'Administrator'},
    {'username': 'student1', 'password': 'pass', 'role': 'student', 'name': 'Student One'},
]
books = [
    {'id': 1, 'title': 'Clean Code', 'author': 'Robert C. Martin', 'isbn': '9780132350884', 'issued': False},
    {'id': 2, 'title': 'JavaScript: The Good Parts', 'author': 'Douglas Crockford', 'isbn': '9780596517748', 'issued': False},
]
transactions = []  # list of {book_id, username, issued_at, returned_at}


def get_next_book_id():
    return max((b['id'] for b in books), default=0) + 1


def current_user():
    uname = session.get('username')
    if not uname:
        return None
    return next((u for u in users if u['username'] == uname), None)


@app.route('/')
def home():
    return render_template('home.html')


@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username'].strip()
        password = request.form['password']
        role = request.form['role']
        user = next((u for u in users if u['username'] == username and u['password'] == password and u['role'] == role), None)
        if user:
            session['username'] = user['username']
            flash('Logged in successfully.', 'success')
            if role == 'admin':
                return redirect(url_for('admin'))
            return redirect(url_for('student'))
        flash('Invalid credentials.', 'danger')
    return render_template('login.html')


@app.route('/logout')
def logout():
    session.clear()
    flash('Logged out.', 'info')
    return redirect(url_for('home'))


@app.route('/admin')
def admin():
    u = current_user()
    if not u or u['role'] != 'admin':
        flash('Admin login required.', 'danger')
        return redirect(url_for('login'))
    q = request.args.get('q', '').lower()
    filtered = [b for b in books if not q or q in b['title'].lower() or q in b['author'].lower() or q in b['isbn'].lower()]
    # simple report data
    total = len(books)
    issued = sum(1 for b in books if b['issued'])
    active_users = len(set(t['username'] for t in transactions))
    return render_template('admin.html', books=filtered, total=total, issued=issued, active_users=active_users)


@app.route('/student')
def student():
    u = current_user()
    if not u or u['role'] != 'student':
        flash('Student login required.', 'danger')
        return redirect(url_for('login'))
    q = request.args.get('q', '').lower()
    filtered = [b for b in books if not q or q in b['title'].lower() or q in b['author'].lower() or q in b['isbn'].lower()]
    my_tx = [t for t in transactions if t['username'] == u['username']]
    return render_template('student.html', books=filtered, my_tx=my_tx, all_books=books)


@app.route('/add_book', methods=['POST'])
def add_book():
    u = current_user()
    if not u or u['role'] != 'admin':
        flash('Admin login required.', 'danger')
        return redirect(url_for('login'))
    title = request.form.get('title', '').strip()
    author = request.form.get('author', '').strip()
    isbn = request.form.get('isbn', '').strip()
    if not title or not author or not isbn:
        flash('All fields are required.', 'danger')
        return redirect(url_for('admin'))
    new = {'id': get_next_book_id(), 'title': title, 'author': author, 'isbn': isbn, 'issued': False}
    books.append(new)
    flash('Book added.', 'success')
    return redirect(url_for('admin'))


@app.route('/delete_book/<int:book_id>', methods=['POST'])
def delete_book(book_id):
    u = current_user()
    if not u or u['role'] != 'admin':
        flash('Admin login required.', 'danger')
        return redirect(url_for('login'))
    global books
    books = [b for b in books if b['id'] != book_id]
    flash('Book deleted (if existed).', 'info')
    return redirect(url_for('admin'))


@app.route('/issue/<int:book_id>', methods=['POST'])
def issue(book_id):
    u = current_user()
    if not u:
        flash('Login required.', 'danger')
        return redirect(url_for('login'))
    book = next((b for b in books if b['id'] == book_id), None)
    if not book or book['issued']:
        flash('Book not available.', 'danger')
        return redirect(url_for('student'))
    book['issued'] = True
    transactions.append({'book_id': book_id, 'username': u['username'], 'issued_at': datetime.utcnow().isoformat(), 'returned_at': None})
    flash('Book issued to you.', 'success')
    return redirect(url_for('student'))


@app.route('/return/<int:book_id>', methods=['POST'])
def return_book(book_id):
    u = current_user()
    if not u:
        flash('Login required.', 'danger')
        return redirect(url_for('login'))
    book = next((b for b in books if b['id'] == book_id), None)
    if not book:
        flash('Book not found.', 'danger')
        return redirect(url_for('student'))
    book['issued'] = False
    # find last transaction for this book and user
    for t in reversed(transactions):
        if t['book_id'] == book_id and t['username'] == u['username'] and not t['returned_at']:
            t['returned_at'] = datetime.utcnow().isoformat()
            break
    flash('Book returned. Thank you!', 'success')
    return redirect(url_for('student'))


@app.route('/reports')
def reports():
    u = current_user()
    if not u or u['role'] != 'admin':
        flash('Admin login required.', 'danger')
        return redirect(url_for('login'))
    return render_template('reports.html', books=books, transactions=transactions)


if __name__ == '__main__':
    app.run(debug=True)
