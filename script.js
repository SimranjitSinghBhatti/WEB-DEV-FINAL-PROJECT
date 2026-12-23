// ExamSeat: client-side examination seating generator.

// Read one roll number and department per line; reject duplicate roll numbers.
function parseStudents(text) {
    const students = [];
    const seen = new Set();
    for (const [i, line] of text.split(/\r?\n/).entries()) {
        if (!line.trim()) continue;
        const parts = line.split(',').map(part => part.trim());
        if (parts.length !== 2 || !parts[0] || !parts[1]) {
            throw new Error(`Line ${i + 1}: enter a roll number and department separated by a comma.`);
        }
        const [roll, department] = parts;
        const key = roll.toUpperCase();
        if (seen.has(key)) throw new Error(`Duplicate roll number: ${roll} (line ${i + 1}).`);
        seen.add(key);
        students.push({ roll, department: department.toUpperCase() });
    }
    if (!students.length) throw new Error('Enter at least one student.');
    return students;
}

function countConflicts(seats, rows, columns) {
    let conflicts = 0;
    seats.forEach((hall) => {
        hall.forEach((student, i) => {
            if (!student) return;
            const right = i % columns < columns - 1 ? hall[i + 1] : null;
            const below = i + columns < rows * columns ? hall[i + columns] : null;
            if (right && right.department === student.department) conflicts++;
            if (below && below.department === student.department) conflicts++;
        });
    });
    return conflicts;
}

// Try two layouts and retain the one with fewer adjacent department conflicts.
function generateSeating(students, hallCount, rows, columns, separate) {
    const perHall = rows * columns;
    const capacity = hallCount * perHall;
    if (students.length > capacity) {
        throw new Error(`Not enough seats: ${students.length} students, ${capacity} seats. Add at least ${students.length - capacity} seats.`);
    }
    const emptyLayout = () => Array.from({ length: hallCount }, () => Array(perHall).fill(null));
    if (!separate) {
        const seats = emptyLayout();
        students.forEach((student, i) => { seats[Math.floor(i / perHall)][i % perHall] = student; });
        return { seats, conflicts: countConflicts(seats, rows, columns) };
    }

    const groups = new Map();
    students.forEach(student => {
        if (!groups.has(student.department)) groups.set(student.department, []);
        groups.get(student.department).push(student);
    });
    const orderedGroups = [...groups.values()].sort((a, b) => b.length - a.length);

    // Strategy 1: fill alternating squares of a checkerboard first.
    const checkerboard = emptyLayout();
    const positions = [[], []];
    for (let h = 0; h < hallCount; h++) {
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < columns; c++) {
                positions[(r + c) % 2].push([h, r * columns + c]);
            }
        }
    }
    const order = positions[0].concat(positions[1]);
    orderedGroups.flat().forEach((student, i) => {
        const [h, s] = order[i];
        checkerboard[h][s] = student;
    });

    // Strategy 2: choose the largest remaining department that fits each seat.
    const greedy = emptyLayout();
    const remaining = orderedGroups.map(group => group.slice());
    let blanks = capacity - students.length;
    for (const hall of greedy) {
        for (let i = 0; i < perHall; i++) {
            const left = i % columns === 0 ? null : hall[i - 1];
            const above = i < columns ? null : hall[i - columns];
            const options = remaining.filter(group => group.length).map(group => ({
                group,
                conflicts: Number(left?.department === group[group.length - 1].department)
                    + Number(above?.department === group[group.length - 1].department)
            }));
            options.sort((a, b) => a.conflicts - b.conflicts || b.group.length - a.group.length);
            if (!options.length || (options[0].conflicts > 0 && blanks > 0)) {
                blanks--;
            } else {
                hall[i] = options[0].group.pop();
            }
        }
    }
    const first = countConflicts(checkerboard, rows, columns);
    const second = countConflicts(greedy, rows, columns);
    return first <= second ? { seats: checkerboard, conflicts: first } : { seats: greedy, conflicts: second };
}

function init() {
    const $ = selector => document.querySelector(selector);
    const form = $('#setup form');
    const notice = $('#notice');
    const colors = ['#e0eaff', '#def5e9', '#fff0d5', '#f1e5ff', '#ffe4e8', '#d9f4f8', '#f1f1da', '#e8e9ed'];
    const inks = ['#244397', '#176441', '#80500e', '#5c358b', '#922c4b', '#17616c', '#60601c', '#424a5a'];
    const el = (tag, className, value) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value !== undefined) node.textContent = value;
        return node;
    };
    function showNotice(message, type = '') {
        notice.textContent = message;
        notice.className = `notice ${type}`;
    }
    function clearResults() {
        $('.hall-grid').replaceChildren();
        $('.legend').replaceChildren();
        $('tbody').replaceChildren();
        $('#arrangement h2').textContent = 'Seating arrangement';
        $('#arrangement .section-heading p').textContent = 'Generate a plan to view student seat assignments.';
        $('#arrangement .tag').textContent = 'No plan';
        $('#allocation .section-heading p').textContent = 'No seat assignments yet.';
        const values = ['0', '0', '0 / 0', '0'];
        const descriptions = ['Students in plan', 'Halls in plan', 'Seats used / capacity', 'Duplicate roll numbers'];
        document.querySelectorAll('.stat').forEach((stat, i) => {
            stat.querySelector('strong').textContent = values[i];
            stat.querySelector('small').textContent = descriptions[i];
        });
    }
    function render(students, result, rows, columns, separate) {
        const { seats, conflicts } = result;
        const capacity = seats.length * rows * columns;
        const departments = [...new Set(students.map(s => s.department))];
        const departmentIndex = new Map(departments.map((d, i) => [d, i]));
        function styleDepartment(node, department) {
            const i = departmentIndex.get(department) % colors.length;
            node.style.backgroundColor = colors[i];
            node.style.color = inks[i];
            node.style.borderColor = inks[i];
        }
        clearResults();
        const name = $('#exam').value.trim() || 'Examination';
        const date = $('#date').value;
        $('#arrangement h2').textContent = `${name} — seating arrangement`;
        $('#arrangement .section-heading p').textContent = [date, $('#session').value, `${conflicts} adjacent same-department pair(s)`].filter(Boolean).join(' · ');
        $('#arrangement .tag').textContent = separate && conflicts ? 'Check conflicts' : 'Generated';
        $('#allocation .section-heading p').textContent = `${students.length} students assigned to unique seats.`;
        const values = [students.length, seats.length, `${students.length} / ${capacity}`, 0];
        const descriptions = ['Students in plan', `${rows * columns} seats per hall`, `${capacity - students.length} empty seats`, 'Unique roll numbers enforced'];
        document.querySelectorAll('.stat').forEach((stat, i) => {
            stat.querySelector('strong').textContent = values[i];
            stat.querySelector('small').textContent = descriptions[i];
        });
        departments.forEach(department => {
            const item = el('span');
            const dot = el('i', 'dot');
            styleDepartment(dot, department);
            item.append(dot, document.createTextNode(department));
            $('.legend').append(item);
        });
        const empty = el('span');
        empty.append(el('i', 'dot empty-seat'), document.createTextNode('Empty'));
        $('.legend').append(empty);

        seats.forEach((hall, h) => {
            const hallCode = h < 26 ? String.fromCharCode(65 + h) : String(h + 1);
            const hallName = `Hall ${hallCode}`;
            const article = el('article', 'hall');
            const heading = el('div', 'hall-heading');
            heading.append(el('h3', '', hallName), el('span', '', `${hall.filter(Boolean).length} / ${hall.length} seats`));
            const grid = el('div', 'seats');
            grid.style.gridTemplateColumns = `repeat(${columns}, minmax(65px, 1fr))`;
            hall.forEach((student, i) => {
                const code = `${hallCode}-${String(i + 1).padStart(2, '0')}`;
                const seat = el('div', 'seat');
                seat.append(el('small', '', code), el('strong', '', student ? student.roll : 'Empty'));
                if (student) {
                    styleDepartment(seat, student.department);
                    seat.append(el('small', '', student.department));
                    const tr = el('tr');
                    [student.roll, student.department, hallName, code].forEach(v => tr.append(el('td', '', v)));
                    const status = el('td');
                    status.append(el('span', 'allocated', 'Allocated'));
                    tr.append(status);
                    $('tbody').append(tr);
                } else {
                    seat.classList.add('empty-seat');
                }
                grid.append(seat);
            });
            article.append(heading, el('div', 'front', 'INVIGILATOR DESK'), grid);
            $('.hall-grid').append(article);
        });
        if (separate && conflicts) {
            showNotice(`All students have unique seats, but ${conflicts} adjacent same-department pair(s) remain. Try additional seats or halls. This algorithm does not guarantee the optimal layout.`, 'warning');
        } else {
            showNotice(`Seating plan generated for ${students.length} students. ${separate ? 'No horizontal or vertical same-department conflicts.' : 'Department separation was not requested.'}`, 'success-notice');
        }
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        try {
            const students = parseStudents($('#students').value);
            const dimensions = ['#halls', '#rows', '#columns'].map(id => Number($(id).value));
            if (dimensions.some(v => !Number.isInteger(v) || v < 1) || dimensions[0] > 50 || dimensions[1] > 30 || dimensions[2] > 30 || dimensions.reduce((a, b) => a * b, 1) > 5000) {
                throw new Error('Enter valid positive whole numbers (up to 50 halls, 30 rows, 30 columns and 5,000 total seats).');
            }
            const [hallCount, rows, columns] = dimensions;
            const separate = $('#separate').checked;
            render(students, generateSeating(students, hallCount, rows, columns, separate), rows, columns, separate);
        } catch (error) {
            clearResults();
            showNotice(error.message, 'error');
        }
    });
    form.addEventListener('reset', () => {
        clearResults();
        showNotice('Form reset. Enter student details and generate a seating plan.');
    });
    form.addEventListener('input', () => {
        clearResults();
        showNotice('Settings changed. Generate a new seating plan.');
    });
    clearResults();
    showNotice('Enter student details and generate a seating plan.');
}

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', init);
