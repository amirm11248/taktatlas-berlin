from pilot import *

scenarios = []
for day, step, speed in [
    (1, 300, 1.2),
    (1, 60, 1.2),
    (1, 300, 1),
    (1, 300, 1.4),
    (4, 300, 1.2),
]:
    baseline = run(0, day, step, speed)
    if not scenarios:
        for ctrl in [0, 10800]:
            assert np.array_equal(baseline, run(ctrl))
        save("pilot", baseline)
    gains = []

    def metrics(v):
        return np.stack(
            [
                (v[:, :, 1] >= 0).mean(1),
                v[:, : 5400 // step, 4].mean(1),
                v[:, :, 5].mean(1),
                v[:, :, 3].mean(1),
            ],
            axis=1,
        )

    for shift in offsets[1:]:
        after = run(shift, day, step, speed)
        assert np.all((after[:, :, 1] >= 0) >= (baseline[:, :, 1] >= 0)) and np.all(
            after[:, :, 3:6] >= baseline[:, :, 3:6]
        )
        change = (metrics(after) - metrics(baseline)).T @ weights
        change[2:] /= weights.sum()
        gains.append(change.round(4).tolist())
    scenarios.append(gains)
    print(day, step, speed, gains, flush=True)
    save("scenarios", scenarios)
