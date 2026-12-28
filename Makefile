PY := .venv/bin/python
RAW := data/raw/snapshot-01
C := data/cache
CXXFLAGS := -std=c++17 -O3 -pthread
.PHONY: probe pilot baseline scenarios verify web release rebuild qa
$(PY):
	python3.14 -m venv .venv
	.venv/bin/pip install -r requirements.txt
probe: $(PY)
	mkdir -p $(RAW) $(C) web/public/data
	cd $(RAW) && ../../../$(PY) ../../../src/probe.py > audit.txt
	$(PY) src/fetch.py
$(C)/route: src/route.cpp
	mkdir -p $(C)
	$(CXX) $(CXXFLAGS) $< -o $@
$(C)/walk: src/walk.cpp
	mkdir -p $(C)
	$(CXX) $(CXXFLAGS) $< -o $@
pilot: probe $(C)/walk $(C)/route
	$(PY) src/schedule.py
	$(PY) src/geo.py
	$(PY) src/context.py
	$(PY) src/input.py
	cd $(C) && ./walk <graph >links
	$(PY) src/select_pilot.py
baseline: $(C)/route
	cd $(C) && ./route 1 -1 0 300 1.2 0 >tue && ./route 2 -1 0 300 1.2 0 >sun
scenarios: $(C)/route
	$(PY) src/scenarios.py
	$(PY) src/trace.py
	$(PY) src/export.py
verify: $(C)/route
	$(PY) tests/test_router.py
	$(PY) tests/check_data.py
web: verify-public
	python3 tools/package.py
	cd web && npm run build
qa:
	cd web && npm test
.PHONY: verify-public replay release frozen-analysis rebuild
$(C)/seconds: src/seconds.cpp
	mkdir -p $(C)
	$(CXX) $(CXXFLAGS) $< -o $@
verify-public: $(C)/route
	python3 tests/test_router.py
	python3 tests/test_intervals.py
	python3 tests/check_data.py --public
	python3 tests/check_v2.py
replay: $(C)/seconds
	python3 src/replay.py
	python3 src/replay_v2.py
rebuild: $(PY)
	$(PY) tools/rebuild.py
frozen-analysis: $(C)/route $(C)/walk
	$(PY) src/schedule.py
	$(PY) src/schedule.py --wide
	cp web/public/data/map.json $(C)/legacy-map.json
	$(PY) src/geo.py
	mv $(C)/legacy-map.json web/public/data/map.json
	$(PY) src/input.py
	cd $(C) && ./walk <graph >links && ./route 1 -1 0 300 1.2 0 >tue
	$(PY) tests/check_walks.py
	$(PY) src/candidates.py
	$(PY) src/quality.py
	$(PY) src/compare.py
	$(PY) src/publish_v2.py
	$(PY) src/destinations_v2.py
	$(PY) tests/timetable.py
	$(PY) tests/schools.py
	$(PY) tests/raw_audit.py
	$(PY) tests/representative.py
	$(PY) src/evidence.py
	$(PY) src/seal.py
	$(MAKE) verify-public replay
release: verify replay
	$(MAKE) web
	$(MAKE) qa
	python3 tools/check_release.py
