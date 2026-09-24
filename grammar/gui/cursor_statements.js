module.exports = {
  /*
   * SET CURSOR { { FIELD field [LINE line] [[DISPLAY] OFFSET off] }
   *            | { col lin } }.
   *
   * @see https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABAPSET_CURSOR_DYNPRO.html
   */
  set_cursor_statement: $ => seq($.__set_cursor_statement_prefix, "."),

  __set_cursor_statement_prefix: $ =>
    seq(
      ...gen.kws("set", "cursor"),
      choice(
        seq(
          field("field", $.dynpro_field_spec),
          optional(field("line", $.dynpro_line_spec)),
          optional(field("offset", $.dynpro_offset_spec)),
        ),
        seq(
          field("column", $._simple_operand),
          field("line", $._simple_operand),
        ),
      ),
    ),

  dynpro_field_spec: $ =>
    seq(gen.kw("field"), field("field", $._simple_operand)),

  dynpro_line_spec: $ => seq(gen.kw("line"), field("line", $._simple_operand)),

  dynpro_offset_spec: $ =>
    seq(
      optional($.display),
      gen.kw("offset"),
      field("offset", $._simple_operand),
    ),

  display: _ => gen.kw("display"),
};
