extends RefCounted
# Local or remote intent. No position, speed or inventory supplied by the client.
var sequence: int
var axis: Vector2
var yaw: float
var sprint: bool
var jump: bool
var slide: bool

func _init(seq: int, direction: Vector2, heading: float, fast: bool, hop: bool, dive=false):
	sequence = seq
	axis = direction.limit_length()
	yaw = heading
	sprint = fast
	jump = hop
	slide = dive
