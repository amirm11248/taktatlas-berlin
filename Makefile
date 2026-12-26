PY := .venv/bin/python
RAW := data/raw/snapshot-01
C := data/cache
CXXFLAGS := -std=c++17 -O3 -pthread
.PHONY: probe pilot baseline scenarios verify web release rebuild qa
$(PY): requirements.txt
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
web:
	python3 tests/check_data.py --public
	python3 tools/package.py
	cd web && npm run build
qa:
	cd web && npm test
release: verify
	$(MAKE) web
	$(MAKE) qa
rebuild: pilot
	$(MAKE) baseline
	$(MAKE) scenarios
	$(MAKE) release
