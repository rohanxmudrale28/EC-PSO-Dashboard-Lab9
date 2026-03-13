from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import time

app = Flask(__name__)
CORS(app)  # Allow requests from React frontend

# ─── Objective Function (Rosenbrock Variant) ────────────────────────────────
def objective_function(X):
    x1, x2 = X[:, 0], X[:, 1]
    return 100 * (x1 - x2)**2 + (1 - x1)**2


# ─── Global Best PSO ─────────────────────────────────────────────────────────
def global_best_pso(n_particles=30, max_iter=100, w=0.5, c1=1.5, c2=1.5):
    dim = 2
    bounds = [-5, 5]
    positions = np.random.uniform(bounds[0], bounds[1], (n_particles, dim))
    velocities = np.zeros_like(positions)

    p_best_pos = positions.copy()
    p_best_val = objective_function(p_best_pos)
    g_best_index = np.argmin(p_best_val)
    g_best_pos = p_best_pos[g_best_index].copy()

    convergence = []
    start = time.time()

    for _ in range(max_iter):
        r1, r2 = np.random.rand(n_particles, dim), np.random.rand(n_particles, dim)
        velocities = (w * velocities +
                      c1 * r1 * (p_best_pos - positions) +
                      c2 * r2 * (g_best_pos - positions))
        positions += velocities
        positions = np.clip(positions, bounds[0], bounds[1])

        fitness = objective_function(positions)
        mask = fitness < p_best_val
        p_best_pos[mask] = positions[mask]
        p_best_val[mask] = fitness[mask]

        g_best_index = np.argmin(p_best_val)
        g_best_pos = p_best_pos[g_best_index].copy()

        convergence.append(float(objective_function(np.array([g_best_pos]))[0]))

    end = time.time()
    return g_best_pos.tolist(), float(convergence[-1]), convergence, round(end - start, 4)


# ─── Basic PSO (Local Best) ───────────────────────────────────────────────────
def basic_pso(n_particles=30, max_iter=100, w=0.5, c1=1.5, c2=1.5):
    dim = 2
    bounds = [-5, 5]
    positions = np.random.uniform(bounds[0], bounds[1], (n_particles, dim))
    velocities = np.zeros_like(positions)

    p_best_pos = positions.copy()
    p_best_val = objective_function(p_best_pos)

    convergence = []
    start = time.time()

    for _ in range(max_iter):
        neighbors_idx = np.random.randint(0, n_particles, n_particles)
        l_best_pos = p_best_pos[neighbors_idx]

        r1, r2 = np.random.rand(n_particles, dim), np.random.rand(n_particles, dim)
        velocities = (w * velocities +
                      c1 * r1 * (p_best_pos - positions) +
                      c2 * r2 * (l_best_pos - positions))
        positions += velocities
        positions = np.clip(positions, bounds[0], bounds[1])

        fitness = objective_function(positions)
        mask = fitness < p_best_val
        p_best_pos[mask] = positions[mask]
        p_best_val[mask] = fitness[mask]

        best_idx = np.argmin(p_best_val)
        convergence.append(float(p_best_val[best_idx]))

    end = time.time()
    best_idx = np.argmin(p_best_val)
    return p_best_pos[best_idx].tolist(), float(p_best_val[best_idx]), convergence, round(end - start, 4)


# ─── API Route ────────────────────────────────────────────────────────────────
@app.route('/run', methods=['POST'])
def run_pso():
    data = request.get_json()

    # Read parameters from request (with defaults)
    n_particles = int(data.get('n_particles', 30))
    max_iter    = int(data.get('max_iter', 100))
    w           = float(data.get('w', 0.5))
    c1          = float(data.get('c1', 1.5))
    c2          = float(data.get('c2', 1.5))

    # Run both algorithms
    g_pos, g_score, g_conv, g_time = global_best_pso(n_particles, max_iter, w, c1, c2)
    b_pos, b_score, b_conv, b_time = basic_pso(n_particles, max_iter, w, c1, c2)

    return jsonify({
        'global_best': {
            'position': g_pos,
            'score': g_score,
            'convergence': g_conv,
            'time': g_time
        },
        'basic_pso': {
            'position': b_pos,
            'score': b_score,
            'convergence': b_conv,
            'time': b_time
        }
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})


if __name__ == '__main__':
    app.run(debug=True, port=8000)
