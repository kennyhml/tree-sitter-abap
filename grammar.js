/**
 * @file Abap grammar for tree-sitter
 * @author Kendrick Hommel <kendrick.hommel@gmail.com>
 * @license MIT
 */
global.gen = require("./grammar/_utils/generators.js");
const fs = require("fs");
const path = require("path");

const IDENTIFIER_REGEX = /([a-z_\/%][%a-z\d_\/]*)|(&[1-9])/i;

// ABAP does allow + and - before any number. However, allowing both inside the regex, we run
// into an issue where the lexer considers the offset in a substring access like str+10 as
// a single positive number token. I believe the minus should be safe though, so we can at
// least allow that. An explicit + is rarely ever needed anyway..
const NUMBER_REGEX = /-?\d+/;

/// <reference types="tree-sitter-cli/dsl" />
// @ts-nocheck
module.exports = grammar({
  name: "abap",

  externals: $ => [
    // A single full-line comment, only external scanner can do column check
    $.line_comment,

    // Repeated full-line comments without a gap.
    $.multi_line_comment,

    $._docstring_continuation,

    $.doctag_text,

    $._sql_case_end,

    $.exec_sql_body,

    /**
     * Message type can be the prefix of a message number, and this conflicts
     * with the word rule. There might be a better way to work around this, but
     * I could not find one.
     */
    $.message_type,

    $._error_sentinel,
  ],

  conflicts: $ => [
    // ... FROM 1 TO 5 STEP 2 TO itab <<< conflict at 'TO <dobj>'
    [$.lines_of_spec],
    [$.at_selscreen_statement],
    [$.initialization_event],
    [$.start_of_selection_event],
    [$.load_of_program_event],
    [$._named_argument_list],
    [$.select_statement],
    [$.with_statement],
    [$.__sql_modify_prefix, $.name_reference],
    [$.__sql_delete_prefix, $.name_reference],
  ],

  extras: $ => [
    $.line_comment,
    $.inline_comment,
    $.pseudo_comment,
    $.pragma,
    $.multi_line_comment,

    // THIS MUST BE A REGEX! Putting it inside a rule or the external scanner causes
    // token.immediate() to not enforce the absence of whitespaces. In return, that
    // causes some complications inside the external scanner (explained there).
    /\s/,
  ],

  supertypes: $ => [
    $.typing,
    $.simple_statement,
    $.reserved_statement,
    $.business_object,

    $.name_reference,
    $.literal,
    $.access_expression,
    $.primary_expression,
    $.expression,
    $._contextual_expression,
    $._character_position,

    $.constructor_expression,
    $.iteration_expression,
    $.calculation_expression,
    $.string_expression,
    $.itab_comp,
    $.sql_column_spec,
  ],

  word: $ => $.__name,

  rules: {
    source: $ => {
      // Required for aliasing rules in the generators.
      gen.state.grammarProxy = $;

      return repeat(
        choice(
          $.expression,
          $.simple_statement,
          $.reserved_statement,
          $.docstring,
        ),
      );
    },

    /**
     * A statement that may appear anywhere in the code. This doesnt necessarily
     * mean it needs to be valid or meaningful in the current position, but it
     * excludes things such as event processing blocks or class declarations,
     * which is needed e.g because the start of such an event block may terminate
     * another rather than becoming part of it.
     */
    simple_statement: $ =>
      prec(
        1,
        choice(
          $.macro_include,

          // Fundamental declarations
          $.data_declaration,
          $.statics_declaration,
          $.field_symbols_declaration,
          $.types_declaration,
          $.constants_declaration,
          $.include_structure,
          $.include_type,

          // ???
          $.assignment,
          $.calculation_assignment,
          $.message_statement,
          $.read_textpool_statement,
          $.insert_textpool_statement,
          $.open_dataset_statement,
          $.transfer_statement,
          $.read_dataset_statement,
          $.get_dataset_statement,
          $.set_dataset_statement,
          $.free_memory_statement,
          $.delete_from_statement,
          $.import_directory_statement,
          $.export_statement,
          $.import_statement,
          $.function_call,

          // Processing statements
          $.call_function_statement,
          $.call_method_statement,
          $.call_transaction_statement,
          $.leave_to_transaction_statement,
          $.leave_program_statement,
          $.submit_statement,
          $.call_transformation_statement,
          $.concatenate_statement,
          $.condense_statement,
          $.find_statement,
          $.replace_statement,
          $.shift_statement,
          $.split_statement,
          $.clear_statement,
          $.free_statement,
          $.delete_statement,
          $.read_table_statement,
          $.add_statement,
          $.append_statement,
          $.insert_statement,
          $.sort_statement,
          $.move_corresponding_statement,
          $.unpack_statement,
          $.assign_statement,
          $.unassign_statement,
          $.get_reference_statement,
          $.convert_text_statement,
          $.overlay_statement,
          $.translate_statement,
          $.set_bit_statement,
          $.get_bit_statement,
          $.write_to_statement,
          $.get_time_statement,
          $.get_timestamp_statement,
          $.convert_timestamp_statement,
          $.convert_into_timestamp_statement,
          $.convert_utclong_statement,
          $.convert_into_utclong_statement,
          $.collect_statement,
          $.modify_statement,

          $.describe_field_statement,
          $.describe_table_statement,
          $.describe_distance_statement,
          $.create_object_statement,
          $.create_data_statement,
          $.set_parameter_statement,
          $.get_parameter_statement,

          // Program
          $.report_statement,
          $.program_statement,
          $.function_pool_statement,
          $.class_pool_statement,
          $.interface_pool_statement,
          $.type_pool_statement,
          $.include_statement,
          $.perform_statement,
          $.set_update_task_local_statement,
          $.commit_work_statement,
          $.rollback_work_statement,

          // Dynpro
          $.call_sel_screen_statement,
          $.call_screen_statement,
          $.set_pf_status_statement,
          $.get_pf_status_statement,
          $.set_titlebar_statement,
          $.set_cursor_statement,

          // Control flow
          $.try_statement,
          $.loop_at_statement,
          $.loop_at_group_statement,
          $.if_statement,
          $.while_statement,
          $.case_statement,
          $.case_type_of_statement,
          $.do_statement,
          $.return_statement,
          $.exit_statement,
          $.continue_statement,
          $.check_statement,
          $.raise_statement,
          $.raise_shortdump_statement,
          $.raise_exception_statement,
          $.resume_statement,
          $.wait_up_to_statement,

          // testing
          $.assert_statement,
          $.breakpoint_statement,
          $.logpoint_statement,

          $.get_run_time_statement,
          $.set_run_time_clock_resolution_statement,
          $.set_run_time_analyzer_statement,
          $.test_seam_statement,
          $.test_injection_statement,
          $.generate_subroutine_pool_statement,
          $.read_report_statement,
          $.syntax_check_statement,
          $.insert_report_statement,
          $.truncate_dataset_statement,
          $.close_dataset_statement,
          $.delete_dataset_statement,
          $.call_statement,
          $.authority_check_statement,

          $.get_badi_statement,
          $.call_badi_statement,
          $.enhancement_statement,
          $.enhancement_point_statement,
          $.enhancement_section_statement,
          $.wait_for_statement,
          $.receive_results_statement,
          $.raise_event_statement,
          $.raise_entity_event_statement,

          $.set_handler_statement,
          $.sum_statement,

          //rap
          $.authority_check_disable_statement,
          $.commit_entities_statement,
          $.rollback_entities_statement,
          $.convert_key_statement,
          $.get_permissions_statement,
          $.set_entities_statement,
          $.set_locks_statement,
          $.set_flags_statement,
          $.set_names_statement,
          $.modify_entity_statement,
          $.modify_entities_statement,
          $.modify_augmenting_statement,
          $.read_entity_statement,
          $.read_entities_statement,

          // abap sql
          $.sql_delete_statement,
          $.sql_insert_statement,
          $.sql_modify_statement,
          $.sql_update_statement,
          $.select_statement,
          $.with_statement,
          $.open_cursor_statement,
          $.fetch_next_cursor_statement,
          $.close_cursor_statement,

          // Native SQL
          $.exec_sql_statement,

          $._empty_statement,
        ),
      ),

    /**
     * Statements that are only allowed in explicit positions of the source
     * file, e.g directly from the {@link source} rule in the top level.
     *
     * This doesnt neccessarily mean they are meaningful in this position,
     * e.g. a method implementation cant technically appear in the top level,
     * but its fine for permissive parsing.
     */
    reserved_statement: $ =>
      prec.dynamic(
        2,
        choice(
          // OOP
          $.class_declaration,
          $.deferred_class_declaration,
          $.local_friends_declaration,
          $.class_implementation,
          $.class_data_declaration,
          $.interface_declaration,
          $.deferred_interface_declaration,
          $.interfaces_declaration,
          $.methods_declaration,
          $.method_implementation,
          $.class_methods_declaration,
          $.events_declaration,
          $.class_events_declaration,

          // Program
          $.tables_declaration,
          $.form_definition,
          $.function_definition,
          $.module_definition,
          $.macro_definition,
          $.initialization_event,
          $.start_of_selection_event,
          $.load_of_program_event,

          // Dynpro
          $.selection_screen_statement,
          $.parameters_declaration,
          $.select_options_declaration,
          $.at_selscreen_statement,
        ),
      ),

    typing: $ =>
      choice(
        $.builtin_type_spec,
        $.referred_type,
        $.type_line_of,
        $.reference_type,
        $.table_type,
        $.range_type,
        $._derived_type,
      ),

    ...(() => {
      const root = process.cwd();
      const exclude = ["node", "generators.js", "grammar.js"];

      const rules = fs
        .readdirSync(root, { recursive: true, withFileTypes: true })
        .filter(
          f =>
            f.isFile() &&
            f.name.endsWith(".js") &&
            !exclude.find(
              v => (f.parentPath || f.path).includes(v) || f.name == v,
            ),
        )
        .reduce((acc, file) => {
          const fullPath = path.resolve(
            file.parentPath || file.path,
            file.name,
          );
          return Object.assign(acc, require(fullPath));
        }, {});

      return rules;
    })(),

    ...gen.kwRules(),

    ...gen.declaration_and_spec("data", $ => $.identifier),
    ...gen.declaration_and_spec("constants", $ => $.identifier),
    ...gen.declaration_and_spec("statics", $ => $.identifier),
    ...gen.declaration_and_spec("types", $ => $.identifier),

    /**
     * In ABAP, parentheses cant just arbitrarly be added anywhere like in most modern languages.
     * They can, however, be used around arithmetic expressions and logical expressions.
     *
     * WARN: Can cause ambiguity. Consider:
     * value type( ( field = abap_true ) )
     *
     * The parser can get confused here because the value expression receives an expression
     * that could be a parenthesized expression wrapping a logical expression if we allowed it.
     *
     * The best way to solve this is to not allow general expressions as operands in such
     * positions.
     *
     * @see https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENARITH_BRACKETS.html
     */
    parenthesized_expression: $ =>
      prec(
        5,
        seq(
          "(",
          choice(
            $.arithmetic_expression,
            $.bit_expression,
            $._reference_operand,
          ),
          ")",
        ),
      ),

    /**
     * A builtin (keyword) expression resulting in the creation of a certain value.
     *
     * For example `NEW`, `VALUE`, `COND`, etc.. Refer to the link for more examples.
     *
     * https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENCONSTRUCTOR_OPERATOR_GLOSRY.html
     */
    constructor_expression: $ =>
      choice(
        $.switch_expression,
        $.cond_expression,
        $.new_expression,
        $.value_expression,
        $.ref_expression,
        $.conv_expression,
        $.exact_expression,
        $.cast_expression,
        $.corresponding_expression,
        $.filter_expression,
        $.reduce_expression,
      ),

    /** Atomic syntax that refers to a name without asserting what it denotes. */
    name_reference: $ => choice($.identifier, $.field_symbol),

    /** Source literals, including references into the text pool. */
    literal: $ => prec.right(choice($.number, $.string_literal, $.text_symbol)),

    /** Operand forms recognized by an explicit access operator or suffix. */
    access_expression: $ =>
      choice(
        $.component_selection,
        $.table_body_access,
        $.table_expression,
        $.dereference_expression,
        $.substring_access,
      ),

    /** Expressions without an infix calculation or grouping wrapper. */
    primary_expression: $ =>
      choice(
        $.name_reference,
        $.literal,
        $.access_expression,
        $.constructor_expression,
        $.function_call,
      ),

    /**
     * Any syntactically recognizable expression.
     *
     * This taxonomy intentionally does not classify an expression by inferred
     * ABAP type, mutability, or whether a name resolves to a data object.
     */
    expression: $ =>
      choice(
        $.primary_expression,
        $.calculation_expression,
        $.parenthesized_expression,
      ),

    _contextual_expression: $ => choice($._contextual_identifier, $.expression),

    // Restricted source forms used in positions where a full expression causes
    // ambiguity or where the ABAP syntax explicitly requires a single operand.
    _simple_operand: $ =>
      prec(100, choice($._reference_operand, $.literal, $.substring_access)),

    _contextual_simple_operand: $ =>
      choice($._contextual_identifier, $._simple_operand),

    _reference_operand: $ =>
      prec(
        2,
        choice($.name_reference, $.component_selection, $.table_body_access),
      ),

    _call_or_access_operand: $ =>
      choice(
        $._reference_operand,
        $.constructor_expression,
        $.table_expression,
        $.function_call,
      ),

    // https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENCALCULATION_EXPRESSION_GLOSRY.html
    calculation_expression: $ =>
      choice($.arithmetic_expression, $.string_expression, $.bit_expression),

    // The numeric result required by these positions is checked semantically.
    _numeric_position: $ =>
      prec(
        1,
        choice(
          $._reference_operand,
          $.number,
          $.constructor_expression,
          $.function_call,
          $.table_expression,
          $.arithmetic_expression,
        ),
      ),

    _modifiable_target: $ =>
      prec(
        99,
        choice(
          $._reference_operand,
          $.dereference_expression,
          $.substring_access,
        ),
      ),

    _result_target: $ => choice($._modifiable_target, $.declaration_expression),

    // The character-like result required by these positions is checked semantically.
    _character_position: $ =>
      choice(
        $._contextual_identifier,
        $._simple_operand,
        $.constructor_expression,
        $.string_expression,
        $.table_expression,
        $.function_call,
      ),

    _write_target: $ =>
      choice(
        $._modifiable_target,
        $.new_expression,
        $.cast_expression,
        $.table_expression,
        $.declaration_expression,
      ),

    // https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/abapcompute_string.html
    string_expression: $ => choice($.string_template, $.string_concatenation),

    // https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENITAB_COMPONENTS.html
    // prec solves  ... SORT itab BY (var) <<< is var a dynamic itab component spec or an order table spec???
    itab_comp: $ =>
      prec(
        1,
        choice(
          $.identifier,
          $._contextual_identifier,
          $.component_selection,
          $.substring_access,
          $.dynamic_spec,
        ),
      ),

    _constructor_result: $ =>
      choice(
        "#", // inferred
        $.identifier, // explicit
      ),

    /** Expressions remain valid here for permissive parsing and macro-like syntax. */
    statement_block: $ =>
      prec.left(repeat1(choice($.simple_statement, $.docstring, $.expression))),

    /**
     * INCLUDE {TYPE | STRUCTURE} inside struct declaration (BEGIN OF...).
     *
     * https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABAPINCLUDE_TYPE.html
     */

    // lower precedence than dyn spec due to conflicts in sort ... by (comp or otab ???) ...

    table_body_access: $ =>
      seq(field("table", $.identifier), token.immediate("[]")),

    /**
     * When not currently inside a statement, ABAP allows spraying `...` all over the place.
     *
     * For example, this is valid:
     * ```abap
     * METHOD meth.
     * ...  m2( ) ...
     * ENDMETHOD.
     * ```
     * whereas this would be invalid...
     * ```abap
     * METHOD meth.
     * data(lv_result) =  ... m2( ) ...
     * ENDMETHOD.
     * ```
     * ... because it violates the 'not being inside a simple statement' rule.
     */
    _empty_statement: $ => token("."),

    __name: $ => IDENTIFIER_REGEX,

    identifier: $ => prec(-1, $.__name),

    // ABAP permits keywords as names. Keep this expensive lexical fallback
    // scoped to positions where keyword and identifier parses compete.
    _contextual_identifier: $ =>
      alias(
        prec(
          -1,
          choice(
            ...gen.caseInsensitive(
              "value",
              "sum",
              "new",
              "cond",
              "switch",
              "cast",
              "conv",
              "ref",
              "any",
              "filter",
              "reduce",
              "text",
              "initialization",
              "class",
              "method",
              "data",
              "types",
              "constants",
              "test",
              "condense",
              "split",
              "replace",
              "call",
              "if",
              "case",
              "include",
              "perform",
              "form",
              "at",
              "parameters",
              "check",
              "return",
              "continue",
              "exit",
              "try",
              "raise",
              "tables",
              "corresponding",
              "loop",
              "read",
              "sort",
              "insert",
              "delete",
              "append",
              "interfaces",
              "interface",
              "methods",
              "exec",
              "sql",
              "endexec",
            ),
          ),
        ),
        $.identifier,
      ),

    _immediate_identifier: $ =>
      alias(token.immediate(IDENTIFIER_REGEX), $.identifier),

    number: $ => NUMBER_REGEX,
    _immediate_number: $ => alias(token.immediate(NUMBER_REGEX), $.number),
    _immediate_string_literal: $ =>
      alias(
        choice(token.immediate(/'[^']*'/), token.immediate(/`[^`]*`/)),
        $.string_literal,
      ),

    string_literal: $ => choice(/'[^']*'/, /`[^`]*`/),
  },
});
