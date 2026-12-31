import unittest
from main import seed, admit, assign, escalate


class UnitTests(unittest.TestCase):
    def test_priority_and_fifo(self):
        s = seed()
        for k in [2, 2, 2, 2, 3, 0, 0]:
            admit(s, k)
        self.assertEqual([p["id"] for p in s["queue"]], [14, 15, 13])
        s["beds"][0]["p"] = None
        assign(s)
        self.assertEqual(s["beds"][0]["p"]["id"], 14)

    def test_deadline(self):
        a = [dict(at=10, by="", senior=False), dict(at=10, by="doctor", senior=False)]
        escalate(a, 309)
        self.assertFalse(a[0]["senior"])
        escalate(a, 310)
        self.assertTrue(a[0]["senior"])
        self.assertFalse(a[1]["senior"])

class ResponseTests(unittest.TestCase):
    def test_independent_responses(self):
        from main import dispatch, respond, overdue, HTTPException
        s={"calls":[]}
        dispatch(s,{"id":1},"Review",["doctor","nurse"],10)
        nurse,doctor=s["calls"]
        with self.assertRaises(HTTPException):
            respond(nurse,"doctor","accept",11)
        respond(doctor,"doctor","accept",12)
        respond(doctor,"doctor","finish",13)
        self.assertEqual(nurse["ack"],0)
        overdue(s,309)
        self.assertEqual(len(s["calls"]),2)
        overdue(s,310)
        overdue(s,311)
        self.assertEqual(len(s["calls"]),3)
        self.assertEqual(s["calls"][0]["target"],"senior")

    def test_limits(self):
        from main import monitor
        s={"calls":[]}
        p={"id":1,"v":[[145,85]]}
        monitor(s,p,1)
        self.assertFalse(s["calls"])
        p["v"].append([146,84])
        monitor(s,p,2)
        monitor(s,p,3)
        self.assertEqual(len(s["calls"]),4)
