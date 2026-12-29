from dpdp_shield.sessions import SessionStore


def test_map_is_forgotten_after_the_time_limit():
    now = [0.0]
    store = SessionStore(ttl_seconds=10, clock=lambda: now[0])
    session_id = store.save({"<IN_PAN_1>": "x"})
    now[0] = 9
    assert store.get(session_id) == {"<IN_PAN_1>": "x"}
    now[0] = 10
    assert store.get(session_id) is None


def test_oldest_is_dropped_when_full():
    store = SessionStore(max_sessions=2)
    first, second, third = (store.save({"n": str(i)}) for i in range(3))
    assert store.get(first) is None
    assert store.get(second) and store.get(third)


def test_ids_are_different():
    store = SessionStore()
    assert store.save({}) != store.save({})
